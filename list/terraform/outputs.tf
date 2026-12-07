locals {
  certificate_records = [
    for option in aws_acm_certificate.api.domain_validation_options : {
      purpose = "Certificate for the list's address (validation)"
      type    = option.resource_record_type
      name    = option.resource_record_name
      value   = option.resource_record_value
    }
  ]

  address_records = var.attach_domain ? [
    {
      purpose = "The list's address"
      type    = "CNAME"
      name    = "${var.api_domain}."
      value   = aws_apigatewayv2_domain_name.api[0].domain_name_configuration[0].target_domain_name
    }
  ] : []

  dkim_records = [
    for token in aws_sesv2_email_identity.domain.dkim_signing_attributes[0].tokens : {
      purpose = "DKIM"
      type    = "CNAME"
      name    = "${token}._domainkey.${var.domain}."
      value   = "${token}.dkim.amazonses.com"
    }
  ]

  mail_from_records = [
    {
      purpose = "Mail-from domain (bounces return here)"
      type    = "MX"
      name    = "${var.mail_from_domain}."
      value   = "10 feedback-smtp.${var.region}.amazonses.com"
    },
    {
      purpose = "SPF for the mail-from domain"
      type    = "TXT"
      name    = "${var.mail_from_domain}."
      value   = "v=spf1 include:amazonses.com ~all"
    },
  ]

  dmarc_records = [
    {
      purpose = "DMARC. Start at p=none, read the reports, then tighten."
      type    = "TXT"
      name    = "_dmarc.${var.domain}."
      value   = var.dmarc_report_email == "" ? "v=DMARC1; p=none" : "v=DMARC1; p=none; rua=mailto:${var.dmarc_report_email}"
    }
  ]
}

# The DNS records to add by hand, as DNS only (not proxied). Nothing in them is secret.
output "dns_records" {
  description = "Records to add to the domain's DNS."
  value = concat(
    local.certificate_records,
    local.address_records,
    local.dkim_records,
    local.mail_from_records,
    local.dmarc_records,
  )
}

output "form_action" {
  description = "Where the site's form posts, once the address is attached."
  value       = "https://${var.api_domain}/subscribe"
}
