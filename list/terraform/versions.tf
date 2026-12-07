terraform {
  required_version = ">= 1.10"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
    archive = {
      source  = "hashicorp/archive"
      version = "~> 2.7"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.7"
    }
  }

  # The bucket and its region are given when it is initialised (see ../README.md), so that
  # nothing about the account is written here. The state is kept under a key of its own.
  backend "s3" {
    key          = "themaestro-list/terraform.tfstate"
    encrypt      = true
    use_lockfile = true
  }
}

provider "aws" {
  region = var.region

  # Everything this makes that can be tagged carries the same tag.
  default_tags {
    tags = {
      system = local.prefix
    }
  }
}
