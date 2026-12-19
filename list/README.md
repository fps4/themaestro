# The list

The email list of [themaestro.dev](https://themaestro.dev), kept by its author in Amazon SES in an EU region. One small function takes an address from the site's form, sends one confirmation message, adds the address to an SES contact list once the reader follows its link, and removes it when asked. Nothing else keeps a copy of an address, and no script runs on the site's page for it.

This folder is code, and it is MIT licensed (see [LICENSE](../LICENSE)). It is the only part of the repository that is deployed.

| Part | Where |
|---|---|
| The function: plain JavaScript modules, no dependencies beyond the AWS SDK the Lambda runtime provides | [`src/`](src) |
| Its tests (`node:test`), with SES and the table stood in for | [`test/`](test) |
| The infrastructure, as Terraform | [`terraform/`](terraform) |
| The check to run after the first deploy | [`checks/`](checks) |
| The workflow that tests and deploys | [`.github/workflows/list.yml`](../.github/workflows/list.yml) |

Everything the function and its infrastructure hold is named below: this is the whole of it.

## What a visitor meets

| Request | What happens | Answer |
|---|---|---|
| `POST /subscribe` with `email`, and optionally `lang` and the hidden field `website` | A well formed address that is not on the list and was not sent a message in the last day is sent one confirmation message. Nothing is added yet. | A redirect to the `sent` page. The same redirect for an address already on the list, for one sent a message within the day, and for a robot that filled the hidden field. |
| `POST /subscribe` with something that is not an address | Nothing is sent and nothing is kept. | A redirect to the `invalid` page. |
| `GET /confirm?t=…` | Nothing changes. A small page with one button is shown. | The page, with no script on it. An unknown link goes to the `invalid` page. |
| `POST /confirm?t=…` (the button) | Within seven days the address is added to the contact list, opted in to the one topic. Pressed again, or after the reader left, it changes nothing. | A redirect to the `confirmed` page. An unknown or expired link goes to the `invalid` page. |
| `GET /leave?t=…` | Nothing changes. A small page with one button is shown. | The page, with no script on it. |
| `POST /leave?t=…` (the button) | The address is deleted from the contact list, every confirmation still waiting for it is withdrawn, and the table keeps no record of the address. | A redirect to the `left` page. |
| `POST /leave?t=…` with the body `List-Unsubscribe=One-Click`, as mail programs send it for the `List-Unsubscribe-Post` header | The same as the button. | A plain `200`. |

A link in a message only shows a page, because mail scanners open every link in a message and a scanner must not confirm or remove anyone. Only the post changes the list.

Every message carries the link to leave and the `List-Unsubscribe` and `List-Unsubscribe-Post` headers. The confirmation message is in English.

**What leaving means.** The address is removed, and nothing is kept that says it was there: not the contact, not a waiting confirmation, not a hash of it. It gets nothing more unless someone enters it again, and then it is sent one new confirmation message. This is the choice made. The alternative is to keep a keyed "left" mark (a hash, not the address) so that an address that left is never sent a confirmation again; it would stop a stranger from making a reader who left receive one more message, at the price of keeping a record of every address that left, which is what this choice avoids.

### The form the site builds

```html
<form method="post" action="https://list.themaestro.dev/subscribe">
  <input type="email" name="email" required autocomplete="email">
  <input type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px">
  <input type="hidden" name="lang" value="en">
  <button>Keep me posted</button>
</form>
```

`lang` is `en` or `nl` and may be left out. Anything else is treated as `en`.

### The pages the function redirects to

They belong to the site. The function holds the site's address and the four paths as configuration and builds a redirect from nothing else; no address taken from a request is ever redirected to.

| Page | Path (default) | Says |
|---|---|---|
| `sent` | `/list/sent` | A message is on its way if the address was understood; follow the link in it and press the button. |
| `invalid` | `/list/invalid` | The address, or the link, was not understood. |
| `confirmed` | `/list/confirmed` | The address is on the list. |
| `left` | `/list/left` | The address is removed and gets nothing more, unless it is entered again. |

The site's address is `https://themaestro.dev` by default. A language other than `en` puts its code before the path: `/nl/list/sent`. The settings, with their environment names, are `SITE_BASE_URL`, `PATH_SENT`, `PATH_INVALID`, `PATH_CONFIRMED`, `PATH_LEFT` and `LANGUAGES` (default `en,nl`); a value that is not an `https` origin or a plain path makes the function refuse to start.

## How it keeps to its rules

- **The list is the contact list.** An address is in SES's contact list only once confirmed, and is deleted from it on leaving. The table holds an address for at most seven days, until DynamoDB's time to live removes it; a mark that a message went to an address is a keyed hash, not the address.
- **Links cannot be guessed or made.** A confirmation token is 32 random bytes, and the table holds only its hash. A leave link holds the address sealed with AES-256-GCM under a key made from one secret in the function's environment, so it is unreadable and cannot be changed or made up. No link holds an address in the clear.
- **Logs hold no address.** Everything logged is one line of JSON, passed through a filter that replaces anything shaped like an address, because SES's own error messages quote them. A reader is told apart in a log only by eight characters of a keyed hash.
- **One confirmation a day** for an address, written as one conditional write, so two posts at once send one message. A hidden field catches simple robots.
- **A cap for the whole list.** At most `DAILY_CAP` confirmation messages are sent a day (the Terraform variable `daily_cap`, 200 by default), counted in the table. At the cap the visitor gets the same `sent` redirect, nothing is sent, and an alarm tells the architect. It stands in for a limit on each visitor: an HTTP API cannot tell one visitor from another, and a firewall cannot be put in front of it, so the API's own throttle and this cap limit the list as a whole. The price is that a flood can use up the day's cap and keep real readers out until the next day; the alarm is how it is noticed. Raise the variable when the list grows.
- **The same time for every address.** The form's answer takes at least `RESPONSE_FLOOR_MS` (1500 by default), whether the address is new, already on the list, sent a message today, not an address, or a robot, so the time it takes does not say who is on the list. A send is assumed to be much quicker than the floor.
- **Logs have a level that Lambda reads.** The function's log format is JSON, and each line is written with `console.error`, `console.warn` or `console.info`, which Lambda turns into the line's top-level `level`. The metric filters read that level.
- **Bounces and complaints.** Messages go out through an SES configuration set that suppresses an address after a bounce or a complaint, and SES then refuses to write to it again.
- **Essentials plan only.** Nothing turns on a feature that needs the Pro or Enterprise plan or a dedicated address.

## Testing

```sh
cd list
npm ci
npm test
cd terraform && terraform init -backend=false && terraform validate
```

The tests need Node.js 20 or later. They never reach AWS. `npm ci` installs only the two AWS SDK packages, as development dependencies, so the tests use the SDK's own command classes; the function's zip holds none of them.

| Test file | Shows |
|---|---|
| `test/list.test.mjs`, `test/rules.test.mjs` | Taking, confirming, leaving, one group for each rule of the list, what is logged, the cap, the fixed time, and the pages with a button |
| `test/aws.test.mjs` | What is asked of SES and DynamoDB, as the SDK's own commands |
| `test/terraform.test.mjs` | The Terraform: names, tag, suppression, time to live, alarm, the boundary on the function's role |
| `test/workflow.test.mjs` | The workflow: no key, deploy on a push to `main` only, the token on that one job |
| `test/policy.test.mjs` | The role's policy and the two boundaries, as written below, evaluated with request tags and resource tags apart: they keep to the list's own resources |

## Deploying

A push to `main` that changes this folder deploys it, as a role the account trusts for this repository's `main` branch alone, through GitHub's own identity token. The Terraform never creates that role or its boundary; the account's owner makes them once, from a private place, and nothing in this repository can change them. A pull request runs the tests and the Terraform's format and validate checks with no credentials; it cannot assume the role, from a fork or not.

The deploy's log is public, so the workflow masks the account's id (the credentials step's `mask-aws-account-id`), and the role's ARN, the state bucket, the boundary's ARN and the alarm address, before anything is printed. The only output it prints, the DNS records, holds no account detail, and no plan is saved or uploaded.

The deploy job is skipped while the variable `LIST_DEPLOY_ROLE_ARN` is not set, so this can be merged before anything exists in the account. Once the steps below are done, re-run the workflow run of the merge (or push any change to this folder) to deploy.

### What the account's owner does by hand, in order

1. **Make the fenced role and the two boundaries** (next section): the deploy role with its permissions policy and its own boundary, and a second boundary for the function's role. Name them as you like; keep the deploy role's name out of the `themaestro-list-` prefix.
2. **Make a bucket for the state**, private and encrypted, in a region of your choice. The deploy role may touch only the key `themaestro-list/*` in it.
3. **Set the repository variables** (Settings, Secrets and variables, Actions, Variables). They are variables, not secrets: the workflow masks them in its logs.

   | Variable | Holds | Needed |
   |---|---|---|
   | `LIST_DEPLOY_ROLE_ARN` | The deploy role's ARN | yes; the deploy is skipped without it |
   | `LIST_PERMISSIONS_BOUNDARY_ARN` | The ARN of the **function's** boundary, which the function's own role is created with | yes |
   | `LIST_STATE_BUCKET` | The state bucket's name | yes |
   | `LIST_STATE_REGION` | The state bucket's region | yes |
   | `LIST_ALARM_EMAIL` | Where the alarm is sent | yes |
   | `LIST_ATTACH_DOMAIN` | `true` once the certificate's record is in DNS (step 5) | no; unset means not yet |
   | `LIST_DMARC_REPORT_EMAIL` | Where mailbox providers send DMARC reports | no |
   | `LIST_DAILY_CAP` | The most confirmation messages a day for the whole list | no; 200 |

4. **Ask AWS to lift SES's sending limits** for the region. Until it does, SES sends only to addresses verified by hand, so the function can be tried with your own address and is live for readers once AWS grants it. In the SES console, under Account dashboard, request production access, with the use "a confirmed email list, a confirmation message first, bounces and complaints suppressed". Choose the Essentials plan; leave the Pro features off.
5. **Add the DNS records by hand** at the DNS provider, as *DNS only* (not proxied). The deploy writes the list of records to its job summary and to the Terraform output `dns_records`.
   1. The first deploy asks for the certificate and creates everything else. Add the **certificate validation record** it lists, then set `LIST_ATTACH_DOMAIN` to `true` and re-run. This run waits for the certificate (up to 20 minutes) and attaches `list.themaestro.dev`.
   2. Add the **CNAME for `list`** that the second run lists.
   3. Add the **three DKIM CNAMEs**, the **MX and SPF TXT for the mail-from domain** `bounce.themaestro.dev`, and the **DMARC TXT** for `_dmarc.themaestro.dev`. If the domain already has a DMARC record, change it rather than adding a second.
6. **Confirm the alarm subscription**: SNS sends one message to `LIST_ALARM_EMAIL`; follow its link. Three alarms use it: a logged failure, a function that crashes, and the day's cap reached.
7. **Run the checks after the first deploy** (below).

## The role and its boundary

Four documents, to be applied from a private place: the deploy role's trust policy, its permissions policy and its boundary, and the boundary of the function's own role. `<ACCOUNT_ID>`, `<STATE_BUCKET>`, `<DEPLOY_BOUNDARY_NAME>`, `<FUNCTION_BOUNDARY_NAME>`, `<DEPLOY_POLICY_NAME>`, `<DEPLOY_ROLE_NAME>` and `<OTHER_SYSTEMS_PREFIX>` are the placeholders; the region is `eu-central-1`. The role needs GitHub's OpenID Connect provider (`token.actions.githubusercontent.com`) to exist in the account already.

These are a draft that has not been run against an account. The first deploy may name a permission that is missing; add it to the policy, within the same resources. Two things are known to need watching: how API Gateway evaluates tags on the resources below an API, and which read-only actions the Terraform provider asks for in the version in use.

### Deploy role: trust policy

Only a workflow run of this repository on `main` can assume the role. A pull request's token names its own ref and does not match.

GitHub issues this repository an immutable subject: the organisation's id and the repository's id stand in the claim beside the names, so a repository made later under the same name, in the same organisation or another, does not match. The prefix reads `repo:themaestro-dev@370255631/themaestro@1487583420` (read it again with `gh api repos/themaestro-dev/themaestro/actions/oidc/customization/sub` if the repository ever moves). The policy writes the name as a wildcard, because the ids are what hold the identity and a rename must not break the role, and so it uses `StringLike` for the subject; the audience stays an exact match.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Federated": "arn:aws:iam::<ACCOUNT_ID>:oidc-provider/token.actions.githubusercontent.com"
      },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": {
          "token.actions.githubusercontent.com:aud": "sts.amazonaws.com"
        },
        "StringLike": {
          "token.actions.githubusercontent.com:sub": "repo:themaestro-dev@370255631/*@1487583420:ref:refs/heads/main"
        }
      }
    }
  ]
}
```

### Deploy role: permissions policy

What the role may do: only things named `themaestro-list-` or tagged `system = themaestro-list`, the domain's own sending identity, and the state under its own key. Where AWS cannot name a resource before it exists, the statement is limited by the tag in the request instead.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "StateObjects",
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"],
      "Resource": "arn:aws:s3:::<STATE_BUCKET>/themaestro-list/*"
    },
    {
      "Sid": "StateList",
      "Effect": "Allow",
      "Action": "s3:ListBucket",
      "Resource": "arn:aws:s3:::<STATE_BUCKET>",
      "Condition": { "StringLike": { "s3:prefix": "themaestro-list/*" } }
    },
    {
      "Sid": "Function",
      "Effect": "Allow",
      "Action": [
        "lambda:CreateFunction",
        "lambda:DeleteFunction",
        "lambda:GetFunction",
        "lambda:GetFunctionConfiguration",
        "lambda:GetFunctionCodeSigningConfig",
        "lambda:GetFunctionRecursionConfig",
        "lambda:GetRuntimeManagementConfig",
        "lambda:GetPolicy",
        "lambda:ListVersionsByFunction",
        "lambda:UpdateFunctionCode",
        "lambda:UpdateFunctionConfiguration",
        "lambda:AddPermission",
        "lambda:RemovePermission",
        "lambda:TagResource",
        "lambda:UntagResource",
        "lambda:ListTags"
      ],
      "Resource": "arn:aws:lambda:eu-central-1:<ACCOUNT_ID>:function:themaestro-list-*"
    },
    {
      "Sid": "CreateRoleWithBoundary",
      "Effect": "Allow",
      "Action": "iam:CreateRole",
      "Resource": "arn:aws:iam::<ACCOUNT_ID>:role/themaestro-list-*",
      "Condition": {
        "StringEquals": { "iam:PermissionsBoundary": "arn:aws:iam::<ACCOUNT_ID>:policy/<FUNCTION_BOUNDARY_NAME>" }
      }
    },
    {
      "Sid": "ManageRoles",
      "Effect": "Allow",
      "Action": [
        "iam:DeleteRole",
        "iam:GetRole",
        "iam:TagRole",
        "iam:UntagRole",
        "iam:ListRoleTags",
        "iam:PutRolePolicy",
        "iam:DeleteRolePolicy",
        "iam:GetRolePolicy",
        "iam:ListRolePolicies",
        "iam:ListAttachedRolePolicies",
        "iam:ListInstanceProfilesForRole"
      ],
      "Resource": "arn:aws:iam::<ACCOUNT_ID>:role/themaestro-list-*"
    },
    {
      "Sid": "PassTheFunctionsRole",
      "Effect": "Allow",
      "Action": "iam:PassRole",
      "Resource": "arn:aws:iam::<ACCOUNT_ID>:role/themaestro-list-*",
      "Condition": { "StringEquals": { "iam:PassedToService": "lambda.amazonaws.com" } }
    },
    {
      "Sid": "Table",
      "Effect": "Allow",
      "Action": [
        "dynamodb:CreateTable",
        "dynamodb:DeleteTable",
        "dynamodb:DescribeTable",
        "dynamodb:UpdateTable",
        "dynamodb:DescribeTimeToLive",
        "dynamodb:UpdateTimeToLive",
        "dynamodb:DescribeContinuousBackups",
        "dynamodb:DescribeContributorInsights",
        "dynamodb:DescribeKinesisStreamingDestination",
        "dynamodb:ListTagsOfResource",
        "dynamodb:TagResource",
        "dynamodb:UntagResource"
      ],
      "Resource": "arn:aws:dynamodb:eu-central-1:<ACCOUNT_ID>:table/themaestro-list-*"
    },
    {
      "Sid": "ContactListAndSendingSet",
      "Effect": "Allow",
      "Action": [
        "ses:CreateContactList",
        "ses:DeleteContactList",
        "ses:GetContactList",
        "ses:UpdateContactList",
        "ses:CreateConfigurationSet",
        "ses:DeleteConfigurationSet",
        "ses:GetConfigurationSet",
        "ses:PutConfigurationSetSendingOptions",
        "ses:PutConfigurationSetSuppressionOptions",
        "ses:PutConfigurationSetReputationOptions",
        "ses:PutConfigurationSetDeliveryOptions",
        "ses:PutConfigurationSetTrackingOptions",
        "ses:PutConfigurationSetArchivingOptions",
        "ses:PutConfigurationSetVdmOptions",
        "ses:TagResource",
        "ses:UntagResource",
        "ses:ListTagsForResource"
      ],
      "Resource": [
        "arn:aws:ses:eu-central-1:<ACCOUNT_ID>:contact-list/themaestro-list-*",
        "arn:aws:ses:eu-central-1:<ACCOUNT_ID>:configuration-set/themaestro-list-*"
      ]
    },
    {
      "Sid": "SendingIdentityOfThisDomain",
      "Effect": "Allow",
      "Action": [
        "ses:CreateEmailIdentity",
        "ses:DeleteEmailIdentity",
        "ses:GetEmailIdentity",
        "ses:PutEmailIdentityDkimAttributes",
        "ses:PutEmailIdentityDkimSigningAttributes",
        "ses:PutEmailIdentityMailFromAttributes",
        "ses:PutEmailIdentityFeedbackAttributes",
        "ses:PutEmailIdentityConfigurationSetAttributes",
        "ses:TagResource",
        "ses:UntagResource",
        "ses:ListTagsForResource"
      ],
      "Resource": "arn:aws:ses:eu-central-1:<ACCOUNT_ID>:identity/themaestro.dev"
    },
    {
      "Sid": "ApiCreateTagged",
      "Effect": "Allow",
      "Action": "apigateway:POST",
      "Resource": [
        "arn:aws:apigateway:eu-central-1::/apis",
        "arn:aws:apigateway:eu-central-1::/domainnames"
      ],
      "Condition": { "StringEquals": { "aws:RequestTag/system": "themaestro-list" } }
    },
    {
      "Sid": "ApiManageTagged",
      "Effect": "Allow",
      "Action": ["apigateway:GET", "apigateway:POST", "apigateway:PUT", "apigateway:PATCH", "apigateway:DELETE"],
      "Resource": [
        "arn:aws:apigateway:eu-central-1::/apis/*",
        "arn:aws:apigateway:eu-central-1::/domainnames/*",
        "arn:aws:apigateway:eu-central-1::/tags/*"
      ],
      "Condition": { "StringEquals": { "aws:ResourceTag/system": "themaestro-list" } }
    },
    {
      "Sid": "CertificateRequestTagged",
      "Effect": "Allow",
      "Action": "acm:RequestCertificate",
      "Resource": "*",
      "Condition": { "StringEquals": { "aws:RequestTag/system": "themaestro-list" } }
    },
    {
      "Sid": "CertificateManageTagged",
      "Effect": "Allow",
      "Action": [
        "acm:DescribeCertificate",
        "acm:DeleteCertificate",
        "acm:ListTagsForCertificate",
        "acm:AddTagsToCertificate",
        "acm:RemoveTagsFromCertificate"
      ],
      "Resource": "arn:aws:acm:eu-central-1:<ACCOUNT_ID>:certificate/*",
      "Condition": { "StringEquals": { "aws:ResourceTag/system": "themaestro-list" } }
    },
    {
      "Sid": "AlarmTopic",
      "Effect": "Allow",
      "Action": [
        "sns:CreateTopic",
        "sns:DeleteTopic",
        "sns:GetTopicAttributes",
        "sns:SetTopicAttributes",
        "sns:Subscribe",
        "sns:Unsubscribe",
        "sns:GetSubscriptionAttributes",
        "sns:SetSubscriptionAttributes",
        "sns:TagResource",
        "sns:UntagResource",
        "sns:ListTagsForResource"
      ],
      "Resource": [
        "arn:aws:sns:eu-central-1:<ACCOUNT_ID>:themaestro-list-*",
        "arn:aws:sns:eu-central-1:<ACCOUNT_ID>:themaestro-list-*:*"
      ]
    },
    {
      "Sid": "Alarms",
      "Effect": "Allow",
      "Action": [
        "cloudwatch:PutMetricAlarm",
        "cloudwatch:DeleteAlarms",
        "cloudwatch:TagResource",
        "cloudwatch:UntagResource",
        "cloudwatch:ListTagsForResource"
      ],
      "Resource": "arn:aws:cloudwatch:eu-central-1:<ACCOUNT_ID>:alarm:themaestro-list-*"
    },
    {
      "Sid": "AlarmsRead",
      "Effect": "Allow",
      "Action": "cloudwatch:DescribeAlarms",
      "Resource": "*"
    },
    {
      "Sid": "Logs",
      "Effect": "Allow",
      "Action": [
        "logs:CreateLogGroup",
        "logs:DeleteLogGroup",
        "logs:PutRetentionPolicy",
        "logs:DeleteRetentionPolicy",
        "logs:TagResource",
        "logs:UntagResource",
        "logs:ListTagsForResource",
        "logs:TagLogGroup",
        "logs:UntagLogGroup",
        "logs:ListTagsLogGroup",
        "logs:PutMetricFilter",
        "logs:DeleteMetricFilter"
      ],
      "Resource": [
        "arn:aws:logs:eu-central-1:<ACCOUNT_ID>:log-group:/aws/lambda/themaestro-list-*",
        "arn:aws:logs:eu-central-1:<ACCOUNT_ID>:log-group:/aws/lambda/themaestro-list-*:*"
      ]
    },
    {
      "Sid": "LogsRead",
      "Effect": "Allow",
      "Action": ["logs:DescribeLogGroups", "logs:DescribeMetricFilters"],
      "Resource": "arn:aws:logs:eu-central-1:<ACCOUNT_ID>:log-group:*"
    }
  ]
}
```

### Deploy role: permissions boundary

Put on the deploy role. A role's effective permissions are what its policy and its boundary both allow, so the deploy role can never be more than this, whatever its policy is changed to. The first statements are the ceiling, the rest are explicit denials that no policy can lift. It lets the deploy role make a role only with the function's boundary (next document), and never change the trust of a role.

Fill in `<OTHER_SYSTEMS_PREFIX>` with the name prefix of the other systems in the account; add a line for any kind of resource they hold that is not listed.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "CeilingOfTheListsOwnResources",
      "Effect": "Allow",
      "Action": [
        "lambda:*",
        "dynamodb:*",
        "sns:*",
        "logs:*",
        "cloudwatch:*",
        "iam:*"
      ],
      "Resource": [
        "arn:aws:lambda:eu-central-1:<ACCOUNT_ID>:function:themaestro-list-*",
        "arn:aws:dynamodb:eu-central-1:<ACCOUNT_ID>:table/themaestro-list-*",
        "arn:aws:sns:eu-central-1:<ACCOUNT_ID>:themaestro-list-*",
        "arn:aws:sns:eu-central-1:<ACCOUNT_ID>:themaestro-list-*:*",
        "arn:aws:logs:eu-central-1:<ACCOUNT_ID>:log-group:/aws/lambda/themaestro-list-*",
        "arn:aws:logs:eu-central-1:<ACCOUNT_ID>:log-group:/aws/lambda/themaestro-list-*:*",
        "arn:aws:cloudwatch:eu-central-1:<ACCOUNT_ID>:alarm:themaestro-list-*",
        "arn:aws:iam::<ACCOUNT_ID>:role/themaestro-list-*"
      ]
    },
    {
      "Sid": "CeilingOfSes",
      "Effect": "Allow",
      "Action": "ses:*",
      "Resource": [
        "arn:aws:ses:eu-central-1:<ACCOUNT_ID>:contact-list/themaestro-list-*",
        "arn:aws:ses:eu-central-1:<ACCOUNT_ID>:configuration-set/themaestro-list-*",
        "arn:aws:ses:eu-central-1:<ACCOUNT_ID>:identity/themaestro.dev"
      ]
    },
    {
      "Sid": "CeilingOfReads",
      "Effect": "Allow",
      "Action": ["cloudwatch:DescribeAlarms", "logs:DescribeLogGroups", "logs:DescribeMetricFilters"],
      "Resource": "*"
    },
    {
      "Sid": "CeilingOfTheState",
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:PutObject", "s3:DeleteObject", "s3:ListBucket"],
      "Resource": ["arn:aws:s3:::<STATE_BUCKET>", "arn:aws:s3:::<STATE_BUCKET>/themaestro-list/*"]
    },
    {
      "Sid": "CeilingOfCreatingTaggedApis",
      "Effect": "Allow",
      "Action": "apigateway:POST",
      "Resource": ["arn:aws:apigateway:eu-central-1::/apis", "arn:aws:apigateway:eu-central-1::/domainnames"],
      "Condition": { "StringEquals": { "aws:RequestTag/system": "themaestro-list" } }
    },
    {
      "Sid": "CeilingOfRequestingTaggedCertificates",
      "Effect": "Allow",
      "Action": "acm:RequestCertificate",
      "Resource": "*",
      "Condition": { "StringEquals": { "aws:RequestTag/system": "themaestro-list" } }
    },
    {
      "Sid": "CeilingOfManagingTaggedThings",
      "Effect": "Allow",
      "Action": ["apigateway:*", "acm:*"],
      "Resource": [
        "arn:aws:apigateway:eu-central-1::/apis/*",
        "arn:aws:apigateway:eu-central-1::/domainnames/*",
        "arn:aws:apigateway:eu-central-1::/tags/*",
        "arn:aws:acm:eu-central-1:<ACCOUNT_ID>:certificate/*"
      ],
      "Condition": { "StringEquals": { "aws:ResourceTag/system": "themaestro-list" } }
    },
    {
      "Sid": "NeverTheOtherSystems",
      "Effect": "Deny",
      "Action": ["dynamodb:*", "s3:*", "lambda:*", "secretsmanager:*", "ssm:*", "kms:*", "iam:*", "sns:*", "sqs:*"],
      "Resource": [
        "arn:aws:dynamodb:*:<ACCOUNT_ID>:table/<OTHER_SYSTEMS_PREFIX>*",
        "arn:aws:s3:::<OTHER_SYSTEMS_PREFIX>*",
        "arn:aws:s3:::<OTHER_SYSTEMS_PREFIX>*/*",
        "arn:aws:lambda:*:<ACCOUNT_ID>:function:<OTHER_SYSTEMS_PREFIX>*",
        "arn:aws:secretsmanager:*:<ACCOUNT_ID>:secret:<OTHER_SYSTEMS_PREFIX>*",
        "arn:aws:ssm:*:<ACCOUNT_ID>:parameter/<OTHER_SYSTEMS_PREFIX>*",
        "arn:aws:iam::<ACCOUNT_ID>:role/<OTHER_SYSTEMS_PREFIX>*",
        "arn:aws:iam::<ACCOUNT_ID>:policy/<OTHER_SYSTEMS_PREFIX>*",
        "arn:aws:sns:*:<ACCOUNT_ID>:<OTHER_SYSTEMS_PREFIX>*",
        "arn:aws:sqs:*:<ACCOUNT_ID>:<OTHER_SYSTEMS_PREFIX>*"
      ]
    },
    {
      "Sid": "NeverChangeTheDeployRoleOrItsFence",
      "Effect": "Deny",
      "Action": "iam:*",
      "Resource": [
        "arn:aws:iam::<ACCOUNT_ID>:role/<DEPLOY_ROLE_NAME>",
        "arn:aws:iam::<ACCOUNT_ID>:policy/<DEPLOY_BOUNDARY_NAME>",
        "arn:aws:iam::<ACCOUNT_ID>:policy/<FUNCTION_BOUNDARY_NAME>",
        "arn:aws:iam::<ACCOUNT_ID>:policy/<DEPLOY_POLICY_NAME>"
      ]
    },
    {
      "Sid": "NoRoleWithoutTheBoundary",
      "Effect": "Deny",
      "Action": ["iam:CreateRole", "iam:PutRolePermissionsBoundary"],
      "Resource": "*",
      "Condition": {
        "StringNotEquals": { "iam:PermissionsBoundary": "arn:aws:iam::<ACCOUNT_ID>:policy/<FUNCTION_BOUNDARY_NAME>" }
      }
    },
    {
      "Sid": "NoRoleIsGivenAnotherTrust",
      "Effect": "Deny",
      "Action": "iam:UpdateAssumeRolePolicy",
      "Resource": "*"
    },
    {
      "Sid": "NoRoleLosesTheBoundary",
      "Effect": "Deny",
      "Action": "iam:DeleteRolePermissionsBoundary",
      "Resource": "*"
    },
    {
      "Sid": "NoUsersNoKeysNoManagedPolicies",
      "Effect": "Deny",
      "Action": [
        "iam:CreateUser",
        "iam:CreateAccessKey",
        "iam:CreateLoginProfile",
        "iam:AttachRolePolicy",
        "iam:AttachUserPolicy",
        "iam:CreatePolicy",
        "iam:CreatePolicyVersion",
        "iam:SetDefaultPolicyVersion"
      ],
      "Resource": "*"
    }
  ]
}
```

### Function role: permissions boundary

Passed to the Terraform as `LIST_PERMISSIONS_BOUNDARY_ARN`, and put on the function's own role when it is made. It is the function's runtime and nothing else: it does not reach the state bucket, IAM, or anything that is not the list's own table, contact list, sending set and logs.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "TheTable",
      "Effect": "Allow",
      "Action": ["dynamodb:GetItem", "dynamodb:PutItem", "dynamodb:UpdateItem", "dynamodb:DeleteItem"],
      "Resource": "arn:aws:dynamodb:eu-central-1:<ACCOUNT_ID>:table/themaestro-list-*"
    },
    {
      "Sid": "TheContactList",
      "Effect": "Allow",
      "Action": ["ses:GetContact", "ses:CreateContact", "ses:DeleteContact"],
      "Resource": "arn:aws:ses:eu-central-1:<ACCOUNT_ID>:contact-list/themaestro-list-*"
    },
    {
      "Sid": "SendingFromThisDomainThroughTheListsSet",
      "Effect": "Allow",
      "Action": "ses:SendEmail",
      "Resource": [
        "arn:aws:ses:eu-central-1:<ACCOUNT_ID>:identity/themaestro.dev",
        "arn:aws:ses:eu-central-1:<ACCOUNT_ID>:configuration-set/themaestro-list-*"
      ]
    },
    {
      "Sid": "TheOwnLogs",
      "Effect": "Allow",
      "Action": ["logs:CreateLogStream", "logs:PutLogEvents"],
      "Resource": "arn:aws:logs:eu-central-1:<ACCOUNT_ID>:log-group:/aws/lambda/themaestro-list-*:*"
    },
    {
      "Sid": "NeverTheStateNorIam",
      "Effect": "Deny",
      "Action": ["s3:*", "iam:*", "sts:*", "kms:*", "secretsmanager:*", "ssm:*"],
      "Resource": "*"
    }
  ]
}
```

### What no policy can check

IAM has no condition on the trust policy of a role being made, so the deploy role's permissions cannot say "only a role that the Lambda service can assume". What holds instead: the deploy role may pass a role only to Lambda; it may make a role only with the function's boundary; it is denied `iam:UpdateAssumeRolePolicy` altogether, so a role's trust is whatever it was made with; the Terraform makes one role, whose trust is the Lambda service (a test reads it); and whatever a role made with another trust could do is capped by the function's boundary. [`checks/fence.sh`](checks/fence.sh) reads the made role's trust after the first deploy and fails unless it names only `lambda.amazonaws.com`.

## Checks after the first deploy

Two acceptance criteria can only be shown against the live account. Run these once, with your own credentials, after the first deploy.

**The sender passes SPF, DKIM and DMARC.**

1. Wait until SES shows the domain identity as verified, with DKIM *Successful* and the mail-from domain *Successful*: `aws sesv2 get-email-identity --email-identity themaestro.dev --region eu-central-1 --query '{verified:VerifiedForSendingStatus,dkim:DkimAttributes.Status,mailFrom:MailFromAttributes.MailFromDomainStatus}'`.
2. Post your own address to the form (while SES is in its sandbox, verify that address with SES first). In your mailbox, open the confirmation message's original source and read the `Authentication-Results` header: it must say `spf=pass`, `dkim=pass` and `dmarc=pass`, with the domain `themaestro.dev` in each.
3. Open the link in the message and press the button, then open the link to leave and press its button, and check the contact list with `aws sesv2 list-contacts --contact-list-name themaestro-list-contacts --region eu-central-1`.

**The role cannot touch anything else in the account.** [`checks/fence.sh`](checks/fence.sh) asks IAM to simulate the deploy role's permissions, boundary included, and then the function's role, against a few things that are not the list's and a few that are, and reads the function role's trust. It changes nothing.

```sh
list/checks/fence.sh <deploy-role-arn> <account-id> <other-systems-prefix> [<state-bucket>]
```

It must print `refused` for every line about another system (and, for the function's role, the state bucket, IAM and the table of another system) and `allowed` for every line about the list, and its trust must name only the Lambda service. Run it with credentials that may call `iam:SimulatePrincipalPolicy`. IAM's simulator counts the role's boundary and ignores conditions that need a real request, so the lines about tagged API Gateway and certificate resources are decided by the policy's tag conditions and are not shown by it; check those by reading the first deploy's result.

## What has been assumed and not checked

These could only be checked against the live account.

- **The headers.** SES is assumed to pass `List-Unsubscribe` and `List-Unsubscribe-Post` on a simple message sent with `Headers`, and to accept the confirmation message to an address that is not yet a contact.
- **The runtime's SDK.** The function imports `@aws-sdk/client-sesv2` and `@aws-sdk/client-dynamodb` from the Node.js runtime, as an ES module; the runtime is assumed to provide both.
- **The tags on API Gateway.** The permissions policy limits changes to an API or a custom domain by the tag on it, and assumes API Gateway reads the tag of the API for the routes, integrations and stages under it.
- **The provider's reads.** The Terraform provider's version may ask for a read-only action that the policy does not list yet.
- **Suppression.** SES is assumed to apply the configuration set's suppression of bounces and complaints to mail sent through it, as it does the account's own.
- **Lambda's JSON log format.** A line written with `console.error` is assumed to arrive as an object whose top-level `level` is `ERROR`, with the line as its `message`; `console.warn` as `WARN`. The tests model this wrapper; they do not run it.
- **The fixed time.** A send is assumed to take far less than 1.5 seconds. If SES is slower, the answer takes as long as it takes.
