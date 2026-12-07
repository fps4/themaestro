// AC-8 and AC-10, as far as a test can reach them: the role's policy and boundary as written in
// the README are read, and asked what they would let the role do. The account itself is asked
// by checks/fence.sh, which the README says to run after the first deploy.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');

const PLACEHOLDERS = {
  '<ACCOUNT_ID>': '111122223333',
  '<STATE_BUCKET>': 'a-state-bucket',
  '<BOUNDARY_NAME>': 'the-boundary',
  '<DEPLOY_POLICY_NAME>': 'the-deploy-policy',
  '<DEPLOY_ROLE_NAME>': 'github-deploy',
  '<OTHER_SYSTEMS_PREFIX>': 'other-',
};

function documentUnder(heading) {
  const start = readme.indexOf(`### ${heading}`);
  assert.ok(start >= 0, `README has no "${heading}" heading`);
  const fence = readme.indexOf('```json', start);
  const end = readme.indexOf('```', fence + 7);
  let text = readme.slice(fence + 7, end);
  for (const [name, value] of Object.entries(PLACEHOLDERS)) text = text.split(name).join(value);
  return JSON.parse(text);
}

const trust = documentUnder('Deploy role: trust policy');
const policy = documentUnder('Deploy role: permissions policy');
const boundary = documentUnder('Permissions boundary');

const list = (value) => (value === undefined ? [] : Array.isArray(value) ? value : [value]);
const glob = (pattern) => new RegExp(`^${pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.')}$`, 'i');
const matches = (patterns, value) => list(patterns).some((pattern) => glob(pattern).test(value));

// The worst case for a fence: a condition that cannot be seen from here is taken as met for an
// Allow, and as not met for a Deny.
function allows(doc, action, resource) {
  const statements = doc.Statement.filter((s) => matches(s.Action, action) && matches(s.Resource, resource));
  const denied = statements.some((s) => s.Effect === 'Deny' && !s.Condition);
  return !denied && statements.some((s) => s.Effect === 'Allow');
}

const account = PLACEHOLDERS['<ACCOUNT_ID>'];
const region = 'eu-central-1';

const OTHERS = [
  ['dynamodb:GetItem', `arn:aws:dynamodb:${region}:${account}:table/other-orders`],
  ['dynamodb:DeleteTable', `arn:aws:dynamodb:${region}:${account}:table/other-orders`],
  ['dynamodb:Scan', `arn:aws:dynamodb:${region}:${account}:table/orders`],
  ['s3:GetObject', 'arn:aws:s3:::other-data/key'],
  ['s3:PutObject', 'arn:aws:s3:::other-data/key'],
  ['s3:GetObject', 'arn:aws:s3:::a-state-bucket/other-system/terraform.tfstate'],
  ['lambda:UpdateFunctionCode', `arn:aws:lambda:${region}:${account}:function:other-worker`],
  ['lambda:InvokeFunction', `arn:aws:lambda:${region}:${account}:function:worker`],
  ['secretsmanager:GetSecretValue', `arn:aws:secretsmanager:${region}:${account}:secret:other-key-AbCdEf`],
  ['ssm:GetParameter', `arn:aws:ssm:${region}:${account}:parameter/other-key`],
  ['iam:PassRole', `arn:aws:iam::${account}:role/other-worker`],
  ['iam:PutRolePolicy', `arn:aws:iam::${account}:role/other-worker`],
  ['iam:CreateRole', `arn:aws:iam::${account}:role/no-prefix`],
  ['iam:PutRolePolicy', `arn:aws:iam::${account}:role/github-deploy`],
  ['iam:CreateUser', '*'],
  ['iam:AttachRolePolicy', `arn:aws:iam::${account}:role/themaestro-list-function`],
  ['dynamodb:CreateTable', `arn:aws:dynamodb:${region}:${account}:table/no-prefix`],
  ['sns:Publish', `arn:aws:sns:${region}:${account}:no-prefix`],
  ['kms:Decrypt', `arn:aws:kms:${region}:${account}:key/abc`],
  ['ses:SendEmail', `arn:aws:ses:${region}:${account}:identity/other-example.org`],
  ['ses:DeleteContactList', `arn:aws:ses:${region}:${account}:contact-list/other-list`],
];

const OWN = [
  ['dynamodb:CreateTable', `arn:aws:dynamodb:${region}:${account}:table/themaestro-list-pending`],
  ['lambda:UpdateFunctionCode', `arn:aws:lambda:${region}:${account}:function:themaestro-list-function`],
  ['iam:PassRole', `arn:aws:iam::${account}:role/themaestro-list-function`],
  ['iam:PutRolePolicy', `arn:aws:iam::${account}:role/themaestro-list-function`],
  ['iam:CreateRole', `arn:aws:iam::${account}:role/themaestro-list-function`],
  ['ses:CreateContactList', `arn:aws:ses:${region}:${account}:contact-list/themaestro-list-contacts`],
  ['ses:CreateConfigurationSet', `arn:aws:ses:${region}:${account}:configuration-set/themaestro-list-sending`],
  ['ses:CreateEmailIdentity', `arn:aws:ses:${region}:${account}:identity/themaestro.dev`],
  ['sns:CreateTopic', `arn:aws:sns:${region}:${account}:themaestro-list-alarms`],
  ['cloudwatch:PutMetricAlarm', `arn:aws:cloudwatch:${region}:${account}:alarm:themaestro-list-logged-errors`],
  ['logs:CreateLogGroup', `arn:aws:logs:${region}:${account}:log-group:/aws/lambda/themaestro-list-function`],
  ['s3:PutObject', 'arn:aws:s3:::a-state-bucket/themaestro-list/terraform.tfstate'],
  ['s3:GetObject', 'arn:aws:s3:::a-state-bucket/themaestro-list/terraform.tfstate.tflock'],
];

describe('AC-10 · the role and its boundary refuse anything that is not the list’s', () => {
  for (const [action, resource] of OTHERS) {
    it(`refuses ${action} on ${resource}`, () => {
      assert.equal(allows(policy, action, resource), false, 'the permissions policy allows it');
      assert.equal(allows(boundary, action, resource), false, 'the boundary allows it');
    });
  }

  for (const [action, resource] of OWN) {
    it(`allows ${action} on ${resource}, in the policy and within the boundary`, () => {
      assert.equal(allows(policy, action, resource), true, 'the permissions policy does not allow it');
      assert.equal(allows(boundary, action, resource), true, 'the boundary does not allow it');
    });
  }

  it('lets no statement of the permissions policy name everything', () => {
    for (const statement of policy.Statement) {
      assert.equal(statement.Effect, 'Allow');
      for (const action of list(statement.Action)) {
        assert.ok(!/^\*$|^[a-z0-9]+:\*$/i.test(action), `${statement.Sid}: ${action} is a wildcard`);
      }
      const everywhere = list(statement.Resource).includes('*');
      if (everywhere) {
        const readOnly = list(statement.Action).every((a) => /:(Describe|List|Get)/.test(a));
        const tagged = JSON.stringify(statement.Condition || {}).includes('aws:RequestTag/system');
        assert.ok(readOnly || tagged, `${statement.Sid}: names every resource and is neither a read nor limited by the request's tag`);
      }
    }
  });

  it('lets the role make a role only with the boundary, and denies one without it or one that loses it', () => {
    const create = policy.Statement.find((s) => list(s.Action).includes('iam:CreateRole'));
    assert.equal(create.Condition.StringEquals['iam:PermissionsBoundary'], `arn:aws:iam::${account}:policy/the-boundary`);

    const denial = boundary.Statement.find((s) => s.Effect === 'Deny' && list(s.Action).includes('iam:CreateRole'));
    assert.deepEqual(denial.Condition.StringNotEquals, { 'iam:PermissionsBoundary': `arn:aws:iam::${account}:policy/the-boundary` });
    assert.ok(boundary.Statement.some((s) => s.Effect === 'Deny' && list(s.Action).includes('iam:DeleteRolePermissionsBoundary') && !s.Condition));
  });

  it('keeps the role from changing itself, its policy or its boundary', () => {
    const resources = boundary.Statement.find((s) => s.Sid === 'NeverChangeTheDeployRoleOrItsFence');
    assert.equal(resources.Effect, 'Deny');
    assert.deepEqual(
      list(resources.Resource).sort(),
      [`arn:aws:iam::${account}:policy/the-boundary`, `arn:aws:iam::${account}:policy/the-deploy-policy`, `arn:aws:iam::${account}:role/github-deploy`].sort(),
    );
  });

  it('limits changes to API Gateway and certificates by the list’s tag', () => {
    for (const statement of [...policy.Statement, ...boundary.Statement]) {
      if (statement.Effect !== 'Allow') continue;
      const touches = list(statement.Action).some((a) => /^(apigateway|acm):/.test(a));
      if (!touches) continue;
      const condition = JSON.stringify(statement.Condition || {});
      assert.match(condition, /"aws:(Request|Resource)Tag\/system":"themaestro-list"/, `${statement.Sid} is not limited by the tag`);
    }
  });

  it('gives the function’s own permissions, made by the Terraform, nothing the boundary does not allow', () => {
    const terraform = readFileSync(new URL('../terraform/main.tf', import.meta.url), 'utf8');
    const block = terraform.slice(terraform.indexOf('data "aws_iam_policy_document" "function" {'), terraform.indexOf('resource "aws_iam_role_policy" "function"'));
    const actions = [...block.matchAll(/"((?:dynamodb|ses|logs):[A-Za-z]+)"/g)].map((m) => m[1]);
    assert.ok(actions.length >= 8);
    const samples = {
      dynamodb: `arn:aws:dynamodb:${region}:${account}:table/themaestro-list-pending`,
      ses: `arn:aws:ses:${region}:${account}:identity/themaestro.dev`,
      logs: `arn:aws:logs:${region}:${account}:log-group:/aws/lambda/themaestro-list-function:*`,
    };
    for (const action of actions) {
      const resource = action.startsWith('ses:') && /Contact/.test(action)
        ? `arn:aws:ses:${region}:${account}:contact-list/themaestro-list-contacts`
        : samples[action.split(':')[0]];
      assert.equal(allows(boundary, action, resource), true, `${action} is not within the boundary`);
    }
  });
});

describe('AC-8 · only this repository’s main branch can assume the role', () => {
  it('trusts GitHub’s identity provider for this repository’s main branch, exactly', () => {
    assert.equal(trust.Statement.length, 1);
    const [statement] = trust.Statement;
    assert.equal(statement.Action, 'sts:AssumeRoleWithWebIdentity');
    assert.deepEqual(Object.keys(statement.Condition), ['StringEquals']);
    assert.equal(statement.Condition.StringEquals['token.actions.githubusercontent.com:sub'], 'repo:fps4/themaestro:ref:refs/heads/main');
    assert.equal(statement.Condition.StringEquals['token.actions.githubusercontent.com:aud'], 'sts.amazonaws.com');
    assert.ok(!JSON.stringify(trust).includes('*'), 'no wildcard in the trust policy');
  });
});
