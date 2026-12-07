variable "region" {
  description = "The AWS region. An EU region, so that the addresses stay in the EU."
  type        = string
  default     = "eu-central-1"

  validation {
    condition     = startswith(var.region, "eu-")
    error_message = "The list is kept in an EU region."
  }
}

variable "permissions_boundary_arn" {
  description = "The permissions boundary the function's own role is created with: the one that allows the function's runtime actions and nothing else. Made once, by hand, outside this repository."
  type        = string

  validation {
    condition     = can(regex("^arn:aws:iam::[0-9]{12}:policy/.+$", var.permissions_boundary_arn))
    error_message = "Give the ARN of an IAM policy."
  }
}

variable "alarm_email" {
  description = "Where the alarm is sent. SNS asks this address to confirm once."
  type        = string

  validation {
    condition     = can(regex("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$", var.alarm_email))
    error_message = "Give an email address."
  }
}

variable "domain" {
  description = "The domain the list sends from. It is verified with SES and signs its mail."
  type        = string
  default     = "themaestro.dev"
}

variable "api_domain" {
  description = "The address the site's form posts to."
  type        = string
  default     = "list.themaestro.dev"
}

variable "mail_from_domain" {
  description = "The domain SES uses as the envelope sender, so that SPF is checked against the domain. A subdomain of `domain`."
  type        = string
  default     = "bounce.themaestro.dev"
}

variable "from_address" {
  description = "What the reader sees as the sender."
  type        = string
  default     = "The Maestro <list@themaestro.dev>"
}

variable "site_base_url" {
  description = "The site a reader is sent back to. The paths are in ../README.md."
  type        = string
  default     = "https://themaestro.dev"
}

variable "dmarc_report_email" {
  description = "Where mailbox providers send their DMARC reports. Empty for none."
  type        = string
  default     = ""
}

variable "attach_domain" {
  description = "False until the certificate's DNS record has been added by hand; then true, and the next run waits for the certificate and attaches the address."
  type        = bool
  default     = false
}

variable "throttle_rate" {
  description = "Requests a second the form's address answers, all visitors together."
  type        = number
  default     = 2
}

variable "throttle_burst" {
  description = "Requests the form's address answers at once, all visitors together."
  type        = number
  default     = 5
}

variable "daily_cap" {
  description = "The most confirmation messages the list sends in a day, for all visitors together. It stands in for a limit on each visitor, which an HTTP API cannot give."
  type        = number
  default     = 200

  validation {
    condition     = var.daily_cap >= 1 && floor(var.daily_cap) == var.daily_cap
    error_message = "Give a whole number of at least 1."
  }
}
