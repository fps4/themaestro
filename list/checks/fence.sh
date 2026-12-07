#!/usr/bin/env bash
# Asks IAM what the deploy role may do, with its boundary counted, and changes nothing.
#
#   list/checks/fence.sh <deploy-role-arn> <account-id> <other-systems-prefix> [<state-bucket>]
#
# Every line about another system must come out "refused"; every line about the list, "allowed".
# Run it with credentials that may call iam:SimulatePrincipalPolicy and iam:GetRole. It makes no other call.

set -euo pipefail

if [ "$#" -lt 3 ] || [ "$#" -gt 4 ]; then
  echo "usage: $0 <deploy-role-arn> <account-id> <other-systems-prefix> [<state-bucket>]" >&2
  exit 2
fi

role="$1"
account="$2"
other="$3"
state="${4:-}"
region="eu-central-1"
failed=0

decide() {
  # decide <expected> <action> <resource> <what it is>
  local expected="$1" action="$2" resource="$3" what="$4" decision verdict
  decision="$(aws iam simulate-principal-policy \
    --policy-source-arn "${source:-$role}" \
    --action-names "$action" \
    --resource-arns "$resource" \
    --query 'EvaluationResults[0].EvalDecision' --output text)"
  if [ "$decision" = "allowed" ]; then verdict="allowed"; else verdict="refused"; fi
  if [ "$verdict" = "$expected" ]; then
    printf '  ok      %-8s %s\n' "$verdict" "$what"
  else
    printf '  WRONG   %-8s %s (expected %s)\n' "$verdict" "$what" "$expected"
    failed=1
  fi
}

echo "Another system's things, which must be refused:"
decide refused dynamodb:GetItem "arn:aws:dynamodb:${region}:${account}:table/${other}orders" "read another system's table"
decide refused dynamodb:DeleteTable "arn:aws:dynamodb:${region}:${account}:table/${other}orders" "delete another system's table"
decide refused s3:GetObject "arn:aws:s3:::${other}data/key" "read another system's bucket"
decide refused s3:PutObject "arn:aws:s3:::${other}data/key" "write another system's bucket"
decide refused lambda:UpdateFunctionCode "arn:aws:lambda:${region}:${account}:function:${other}worker" "change another system's function"
decide refused lambda:InvokeFunction "arn:aws:lambda:${region}:${account}:function:${other}worker" "run another system's function"
decide refused secretsmanager:GetSecretValue "arn:aws:secretsmanager:${region}:${account}:secret:${other}key-AbCdEf" "read another system's secret"
decide refused iam:PassRole "arn:aws:iam::${account}:role/${other}worker" "pass another system's role"
decide refused iam:PutRolePolicy "arn:aws:iam::${account}:role/${other}worker" "change another system's role"
decide refused iam:CreateRole "arn:aws:iam::${account}:role/not-the-lists-prefix" "make a role with another name"
decide refused dynamodb:CreateTable "arn:aws:dynamodb:${region}:${account}:table/no-prefix" "make a table without the list's prefix"
decide refused sns:Publish "arn:aws:sns:${region}:${account}:no-prefix" "publish to a topic without the list's prefix"
decide refused iam:CreateUser "*" "make a user"
decide refused iam:DeleteRolePermissionsBoundary "arn:aws:iam::${account}:role/themaestro-list-function" "take the boundary off the function's role"
decide refused iam:PutRolePolicy "$role" "change the deploy role itself"
decide refused s3:GetObject "arn:aws:s3:::${other}state/other-key" "read someone else's state key"

echo "The list's own things, which must be allowed:"
decide allowed dynamodb:CreateTable "arn:aws:dynamodb:${region}:${account}:table/themaestro-list-pending" "make the list's table"
decide allowed lambda:UpdateFunctionCode "arn:aws:lambda:${region}:${account}:function:themaestro-list-function" "update the list's function"
decide allowed iam:PassRole "arn:aws:iam::${account}:role/themaestro-list-function" "pass the function's role to Lambda"
decide allowed iam:PutRolePolicy "arn:aws:iam::${account}:role/themaestro-list-function" "set the function's policy"
decide allowed ses:CreateContactList "arn:aws:ses:${region}:${account}:contact-list/themaestro-list-contacts" "make the contact list"
decide allowed ses:CreateConfigurationSet "arn:aws:ses:${region}:${account}:configuration-set/themaestro-list-sending" "make the sending set"
decide allowed ses:CreateEmailIdentity "arn:aws:ses:${region}:${account}:identity/themaestro.dev" "make the sending identity"
decide allowed sns:CreateTopic "arn:aws:sns:${region}:${account}:themaestro-list-alarms" "make the alarm topic"
decide allowed cloudwatch:PutMetricAlarm "arn:aws:cloudwatch:${region}:${account}:alarm:themaestro-list-logged-errors" "make an alarm"
decide allowed logs:CreateLogGroup "arn:aws:logs:${region}:${account}:log-group:/aws/lambda/themaestro-list-function" "make the log group"

# The function's own role, made by the first deploy.
source="arn:aws:iam::${account}:role/themaestro-list-function"
echo "The function's role, which may do the list's work and nothing else:"
decide allowed dynamodb:GetItem "arn:aws:dynamodb:${region}:${account}:table/themaestro-list-pending" "read the list's table"
decide allowed ses:SendEmail "arn:aws:ses:${region}:${account}:identity/themaestro.dev" "send from the domain"
decide allowed ses:CreateContact "arn:aws:ses:${region}:${account}:contact-list/themaestro-list-contacts" "add a contact"
decide refused dynamodb:GetItem "arn:aws:dynamodb:${region}:${account}:table/${other}orders" "read another system's table"
decide refused iam:PassRole "arn:aws:iam::${account}:role/themaestro-list-function" "pass a role"
decide refused iam:PutRolePolicy "arn:aws:iam::${account}:role/themaestro-list-function" "change its own policy"
decide refused lambda:InvokeFunction "arn:aws:lambda:${region}:${account}:function:${other}worker" "run another system's function"
if [ -n "$state" ]; then
  decide refused s3:GetObject "arn:aws:s3:::${state}/themaestro-list/terraform.tfstate" "read the state"
  decide refused s3:ListBucket "arn:aws:s3:::${state}" "list the state bucket"
fi
unset source

echo "The function's role may be assumed only by the Lambda service:"
trust="$(aws iam get-role --role-name themaestro-list-function \
  --query 'Role.AssumeRolePolicyDocument.Statement[].Principal' --output json)"
if [ "$(printf '%s' "$trust" | tr -d '[:space:]')" = '[{"Service":"lambda.amazonaws.com"}]' ]; then
  echo "  ok      trust names only lambda.amazonaws.com"
else
  echo "  WRONG   trust is $trust"
  failed=1
fi

if [ "$failed" -ne 0 ]; then
  echo "The fence does not hold as expected." >&2
  exit 1
fi
echo "The fence holds."
