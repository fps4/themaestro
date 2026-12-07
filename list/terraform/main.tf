locals {
  # Every resource this makes has a name that starts with this and carries the tag set in
  # versions.tf. The two exceptions are the ones SES names by the domain itself: the sending
  # identity (`var.domain`) and, under it, its mail-from settings.
  prefix = "themaestro-list"
}

# ---------------------------------------------------------------------------------------------
# The addresses: an SES contact list, and a table for the ones still waiting to be confirmed.
# ---------------------------------------------------------------------------------------------

resource "aws_sesv2_contact_list" "contacts" {
  contact_list_name = "${local.prefix}-contacts"
  description       = "Readers who asked, and confirmed, to hear when a part of the method is added or changed."

  topic {
    topic_name                  = "news"
    display_name                = "News of The Maestro"
    description                 = "A part of the method is added or changed."
    default_subscription_status = "OPT_OUT"
  }
}

# What a message is sent through. An address that bounces or whose reader marks the message as
# spam is put on this set's suppression list by SES, and is not written to again.
resource "aws_sesv2_configuration_set" "sending" {
  configuration_set_name = "${local.prefix}-sending"

  sending_options {
    sending_enabled = true
  }

  suppression_options {
    suppressed_reasons = ["BOUNCE", "COMPLAINT"]
  }
}

resource "aws_dynamodb_table" "pending" {
  name         = "${local.prefix}-pending"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "pk"

  attribute {
    name = "pk"
    type = "S"
  }

  # An address never confirmed is forgotten: DynamoDB deletes the item after its expiry.
  ttl {
    attribute_name = "ttl"
    enabled        = true
  }
}

# ---------------------------------------------------------------------------------------------
# The sender: the domain, verified with SES, signing its mail, with its own mail-from domain.
# ---------------------------------------------------------------------------------------------

resource "aws_sesv2_email_identity" "domain" {
  email_identity = var.domain

  dkim_signing_attributes {
    next_signing_key_length = "RSA_2048_BIT"
  }
}

resource "aws_sesv2_email_identity_mail_from_attributes" "domain" {
  email_identity         = aws_sesv2_email_identity.domain.email_identity
  mail_from_domain       = var.mail_from_domain
  behavior_on_mx_failure = "USE_DEFAULT_VALUE"
}

# ---------------------------------------------------------------------------------------------
# The function.
# ---------------------------------------------------------------------------------------------

# The key every token is made from. It is in this state and in the function's environment, and
# nowhere else. Changing it makes every link already sent stop working.
resource "random_password" "token_secret" {
  length  = 64
  special = false
}

data "archive_file" "function" {
  type        = "zip"
  source_dir  = "${path.module}/../src"
  output_path = "${path.module}/build/function.zip"
}

resource "aws_cloudwatch_log_group" "function" {
  name              = "/aws/lambda/${local.prefix}-function"
  retention_in_days = 30
}

data "aws_iam_policy_document" "function_assume" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}

# The function's own role. It is created with the boundary, whatever its policy says.
resource "aws_iam_role" "function" {
  name                 = "${local.prefix}-function"
  assume_role_policy   = data.aws_iam_policy_document.function_assume.json
  permissions_boundary = var.permissions_boundary_arn
}

data "aws_iam_policy_document" "function" {
  statement {
    sid       = "Table"
    actions   = ["dynamodb:GetItem", "dynamodb:PutItem", "dynamodb:UpdateItem", "dynamodb:DeleteItem"]
    resources = [aws_dynamodb_table.pending.arn]
  }

  statement {
    sid       = "Contacts"
    actions   = ["ses:GetContact", "ses:CreateContact", "ses:DeleteContact"]
    resources = [aws_sesv2_contact_list.contacts.arn]
  }

  statement {
    sid       = "Send"
    actions   = ["ses:SendEmail"]
    resources = [aws_sesv2_email_identity.domain.arn, aws_sesv2_configuration_set.sending.arn]
  }

  statement {
    sid       = "Logs"
    actions   = ["logs:CreateLogStream", "logs:PutLogEvents"]
    resources = ["${aws_cloudwatch_log_group.function.arn}:*"]
  }
}

resource "aws_iam_role_policy" "function" {
  name   = "${local.prefix}-function"
  role   = aws_iam_role.function.id
  policy = data.aws_iam_policy_document.function.json
}

resource "aws_lambda_function" "list" {
  function_name = "${local.prefix}-function"
  role          = aws_iam_role.function.arn
  runtime       = "nodejs24.x"
  architectures = ["arm64"]
  handler       = "index.handler"
  memory_size   = 256
  timeout       = 10

  filename         = data.archive_file.function.output_path
  source_code_hash = data.archive_file.function.output_base64sha256

  environment {
    variables = {
      API_BASE_URL      = "https://${var.api_domain}"
      SITE_BASE_URL     = var.site_base_url
      CONTACT_LIST      = aws_sesv2_contact_list.contacts.contact_list_name
      TOPIC             = "news"
      TABLE             = aws_dynamodb_table.pending.name
      FROM_ADDRESS      = var.from_address
      CONFIGURATION_SET = aws_sesv2_configuration_set.sending.configuration_set_name
      TOKEN_SECRET      = random_password.token_secret.result
      DAILY_CAP         = tostring(var.daily_cap)
    }
  }

  # JSON, so that each line is an object whose "level" is the one the function logs with
  # (console.error is ERROR, console.warn is WARN), which the metric filters below read. In the
  # default text format a prefix comes before the line and the filters would never match.
  logging_config {
    log_format            = "JSON"
    log_group             = aws_cloudwatch_log_group.function.name
    application_log_level = "INFO"
    system_log_level      = "WARN"
  }

  depends_on = [aws_cloudwatch_log_group.function, aws_iam_role_policy.function]
}

# ---------------------------------------------------------------------------------------------
# Its address: an HTTP API in front of the function, on a domain of its own. A function's own
# URL cannot answer on a domain, so the API is what the domain points at.
# ---------------------------------------------------------------------------------------------

resource "aws_apigatewayv2_api" "list" {
  name          = "${local.prefix}-api"
  protocol_type = "HTTP"

  # Once the domain is attached, it is the only way in.
  disable_execute_api_endpoint = var.attach_domain
}

resource "aws_apigatewayv2_integration" "list" {
  api_id                 = aws_apigatewayv2_api.list.id
  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.list.invoke_arn
  payload_format_version = "2.0"
}

resource "aws_apigatewayv2_route" "list" {
  for_each = toset(["POST /subscribe", "GET /confirm", "POST /confirm", "GET /leave", "POST /leave"])

  api_id    = aws_apigatewayv2_api.list.id
  route_key = each.value
  target    = "integrations/${aws_apigatewayv2_integration.list.id}"
}

resource "aws_apigatewayv2_stage" "default" {
  api_id      = aws_apigatewayv2_api.list.id
  name        = "$default"
  auto_deploy = true

  # The limit at the edge. HTTP APIs count requests for all visitors together, not for each, so
  # this keeps a flood from becoming a bill and the sender's standing from going; one visitor
  # cannot be told from another here.
  default_route_settings {
    throttling_rate_limit  = var.throttle_rate * 5
    throttling_burst_limit = var.throttle_burst * 5
  }

  route_settings {
    route_key              = "POST /subscribe"
    throttling_rate_limit  = var.throttle_rate
    throttling_burst_limit = var.throttle_burst
  }
}

resource "aws_lambda_permission" "api" {
  statement_id  = "${local.prefix}-api"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.list.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.list.execution_arn}/*/*"
}

# The certificate is asked for on the first run. Its validation record is added by hand, in DNS,
# from `dns_records` in the outputs; `attach_domain` is then set, and the next run waits for the
# certificate to be issued and attaches the address.
resource "aws_acm_certificate" "api" {
  domain_name       = var.api_domain
  validation_method = "DNS"

  lifecycle {
    create_before_destroy = true
  }
}

resource "aws_acm_certificate_validation" "api" {
  count = var.attach_domain ? 1 : 0

  certificate_arn = aws_acm_certificate.api.arn

  timeouts {
    create = "20m"
  }
}

resource "aws_apigatewayv2_domain_name" "api" {
  count = var.attach_domain ? 1 : 0

  domain_name = var.api_domain

  domain_name_configuration {
    certificate_arn = aws_acm_certificate_validation.api[0].certificate_arn
    endpoint_type   = "REGIONAL"
    security_policy = "TLS_1_2"
  }
}

resource "aws_apigatewayv2_api_mapping" "api" {
  count = var.attach_domain ? 1 : 0

  api_id      = aws_apigatewayv2_api.list.id
  domain_name = aws_apigatewayv2_domain_name.api[0].id
  stage       = aws_apigatewayv2_stage.default.id
}

# ---------------------------------------------------------------------------------------------
# The alarm: a failed send, or a function that fails, reaches the architect's email.
# ---------------------------------------------------------------------------------------------

resource "aws_sns_topic" "alarms" {
  name = "${local.prefix}-alarms"
}

resource "aws_sns_topic_subscription" "alarms" {
  topic_arn = aws_sns_topic.alarms.arn
  protocol  = "email"
  endpoint  = var.alarm_email
}

# The function logs one line for each event, with console.error for a failure and console.warn
# when the day's cap on confirmation messages is reached; Lambda's JSON format puts the method's
# level at the top of each line.
resource "aws_cloudwatch_log_metric_filter" "errors" {
  name           = "${local.prefix}-errors"
  log_group_name = aws_cloudwatch_log_group.function.name
  pattern        = "{ $.level = \"ERROR\" }"

  metric_transformation {
    name      = "LoggedErrors"
    namespace = local.prefix
    value     = "1"
  }
}

resource "aws_cloudwatch_metric_alarm" "logged_errors" {
  alarm_name          = "${local.prefix}-logged-errors"
  alarm_description   = "The list failed to take, confirm or remove an address, or SES refused to send."
  namespace           = local.prefix
  metric_name         = "LoggedErrors"
  statistic           = "Sum"
  period              = 300
  evaluation_periods  = 1
  threshold           = 1
  comparison_operator = "GreaterThanOrEqualToThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alarms.arn]

  depends_on = [aws_cloudwatch_log_metric_filter.errors]
}

resource "aws_cloudwatch_log_metric_filter" "cap_reached" {
  name           = "${local.prefix}-cap-reached"
  log_group_name = aws_cloudwatch_log_group.function.name
  pattern        = "{ ($.level = \"WARN\") && ($.message = \"*daily_cap_reached*\") }"

  metric_transformation {
    name      = "CapReached"
    namespace = local.prefix
    value     = "1"
  }
}

resource "aws_cloudwatch_metric_alarm" "cap_reached" {
  alarm_name          = "${local.prefix}-cap-reached"
  alarm_description   = "The day's cap on confirmation messages was reached: either a flood, or the list is doing well. Further addresses were not sent a message today."
  namespace           = local.prefix
  metric_name         = "CapReached"
  statistic           = "Sum"
  period              = 300
  evaluation_periods  = 1
  threshold           = 1
  comparison_operator = "GreaterThanOrEqualToThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alarms.arn]

  depends_on = [aws_cloudwatch_log_metric_filter.cap_reached]
}

resource "aws_cloudwatch_metric_alarm" "function_errors" {
  alarm_name          = "${local.prefix}-function-errors"
  alarm_description   = "The function crashed or could not start."
  namespace           = "AWS/Lambda"
  metric_name         = "Errors"
  dimensions          = { FunctionName = aws_lambda_function.list.function_name }
  statistic           = "Sum"
  period              = 300
  evaluation_periods  = 1
  threshold           = 1
  comparison_operator = "GreaterThanOrEqualToThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alarms.arn]
}
