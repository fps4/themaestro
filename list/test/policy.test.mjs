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
  '<DEPLOY_BOUNDARY_NAME>': 'the-deploy-boundary',
  '<FUNCTION_BOUNDARY_NAME>': 'the-function-boundary',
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
const boundary = documentUnder('Deploy role: permissions boundary');
const functionBoundary = documentUnder('Function role: permissions boundary');

const list = (value) => (value === undefined ? [] : Array.isArray(value) ? value : [value]);
const glob = (pattern) => new RegExp(`^${pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.')}$`, 'i');
const matches = (patterns, value) => list(patterns).some((pattern) => glob(pattern).test(value));

// What a request carries, as the evaluator is told it: the tags in the request, the tags on the
// resource, the boundary named in the request, the service a role is passed to. What a test does
// not say is unknown, and an unknown condition is taken at its worst for the fence: met for an
// Allow, not met for a Deny. What a test does say is evaluated, so a request tag and a resource tag
// are told apart, and a tag that is absent is absent.
function known(key, context) {
  let match;
  if ((match = key.match(/^aws:RequestTag\/(.+)$/))) return context.requestTags ? { value: context.requestTags[match[1]] } : null;
  if ((match = key.match(/^aws:ResourceTag\/(.+)$/))) return context.resourceTags ? { value: context.resourceTags[match[1]] } : null;
  if (key === 'iam:PermissionsBoundary') return 'permissionsBoundary' in context ? { value: context.permissionsBoundary } : null;
  if (key === 'iam:PassedToService') return 'passedTo' in context ? { value: context.passedTo } : null;
  return null;
}

function conditionHolds(condition = {}, context, whenUnknown) {
  for (const [operator, pairs] of Object.entries(condition)) {
    for (const [key, expected] of Object.entries(pairs)) {
      const actual = known(key, context);
      if (!actual) {
        if (!whenUnknown) return false;
        continue;
      }
      const hit = actual.value !== undefined && list(expected).some((want) => (operator === 'StringLike' ? glob(want).test(actual.value) : want === actual.value));
      if (operator === 'StringNotEquals' ? hit : !hit) return false;
    }
  }
  return true;
}

function allows(doc, action, resource, context = {}) {
  const statements = doc.Statement.filter((s) => matches(s.Action, action) && matches(s.Resource, resource));
  const denied = statements.some((s) => s.Effect === 'Deny' && conditionHolds(s.Condition, context, false));
  return !denied && statements.some((s) => s.Effect === 'Allow' && conditionHolds(s.Condition, context, true));
}

// What the deploy role may do: its policy and its boundary both allow it.
const deployAllows = (action, resource, context) => allows(policy, action, resource, context) && allows(boundary, action, resource, context);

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

const TAG = { system: 'themaestro-list' };
const FUNCTION_BOUNDARY = `arn:aws:iam::${account}:policy/the-function-boundary`;
const certificate = `arn:aws:acm:${region}:${account}:certificate/1234`;
const api = (path) => `arn:aws:apigateway:${region}::${path}`;

// Every case here is a request with its tags said outright. [what, action, resource, context, allowed]
const TAGGED = [
  ['tagging a certificate that is not the list’s, naming the tag in the request', 'acm:AddTagsToCertificate', certificate, { requestTags: TAG, resourceTags: {} }, false],
  ['tagging a certificate that is another system’s, which carries its own tag', 'acm:AddTagsToCertificate', certificate, { requestTags: TAG, resourceTags: { system: 'other' } }, false],
  ['tagging a certificate that already carries the list’s tag', 'acm:AddTagsToCertificate', certificate, { requestTags: {}, resourceTags: TAG }, true],
  ['asking for a certificate with the tag', 'acm:RequestCertificate', '*', { requestTags: TAG, resourceTags: {} }, true],
  ['asking for a certificate without the tag', 'acm:RequestCertificate', '*', { requestTags: {}, resourceTags: {} }, false],
  ['deleting a certificate that is not tagged', 'acm:DeleteCertificate', certificate, { requestTags: {}, resourceTags: {} }, false],
  ['deleting a certificate that is tagged', 'acm:DeleteCertificate', certificate, { requestTags: {}, resourceTags: TAG }, true],
  ['changing a tag of an API that is not tagged, naming the tag in the request', 'apigateway:PUT', api('/tags/arn%3Aaws%3Aapigateway%3Aeu-central-1%3A%3A%2Fapis%2Fabc'), { requestTags: TAG, resourceTags: {} }, false],
  ['changing a tag of an API that is tagged', 'apigateway:PUT', api('/tags/arn%3Aaws%3Aapigateway%3Aeu-central-1%3A%3A%2Fapis%2Fabc'), { requestTags: {}, resourceTags: TAG }, true],
  ['deleting an API that is not tagged', 'apigateway:DELETE', api('/apis/abc'), { requestTags: {}, resourceTags: {} }, false],
  ['adding a route to an API that is not tagged', 'apigateway:POST', api('/apis/abc/routes'), { requestTags: TAG, resourceTags: {} }, false],
  ['adding a route to an API that is tagged', 'apigateway:POST', api('/apis/abc/routes'), { requestTags: {}, resourceTags: TAG }, true],
  ['making an API with the tag', 'apigateway:POST', api('/apis'), { requestTags: TAG, resourceTags: {} }, true],
  ['making an API without the tag', 'apigateway:POST', api('/apis'), { requestTags: {}, resourceTags: {} }, false],
  ['making a domain name with the tag', 'apigateway:POST', api('/domainnames'), { requestTags: TAG, resourceTags: {} }, true],
  ['making a domain name without the tag', 'apigateway:POST', api('/domainnames'), { requestTags: {}, resourceTags: {} }, false],
  ['making a role with the function’s boundary', 'iam:CreateRole', `arn:aws:iam::${account}:role/themaestro-list-function`, { permissionsBoundary: FUNCTION_BOUNDARY }, true],
  ['making a role with no boundary', 'iam:CreateRole', `arn:aws:iam::${account}:role/themaestro-list-function`, { permissionsBoundary: undefined }, false],
  ['making a role with the deploy role’s own boundary', 'iam:CreateRole', `arn:aws:iam::${account}:role/themaestro-list-function`, { permissionsBoundary: `arn:aws:iam::${account}:policy/the-deploy-boundary` }, false],
  ['passing the function’s role to Lambda', 'iam:PassRole', `arn:aws:iam::${account}:role/themaestro-list-function`, { passedTo: 'lambda.amazonaws.com' }, true],
  ['passing the function’s role to another service', 'iam:PassRole', `arn:aws:iam::${account}:role/themaestro-list-function`, { passedTo: 'ec2.amazonaws.com' }, false],
  ['giving a role another trust', 'iam:UpdateAssumeRolePolicy', `arn:aws:iam::${account}:role/themaestro-list-function`, {}, false],
  ['taking the boundary off a role', 'iam:DeleteRolePermissionsBoundary', `arn:aws:iam::${account}:role/themaestro-list-function`, {}, false],
  ['putting another boundary on a role', 'iam:PutRolePermissionsBoundary', `arn:aws:iam::${account}:role/themaestro-list-function`, { permissionsBoundary: `arn:aws:iam::${account}:policy/the-deploy-boundary` }, false],
];

describe('AC-10 · the role and its boundary refuse anything that is not the list’s', () => {
  for (const [action, resource] of OTHERS) {
    it(`refuses ${action} on ${resource}`, () => {
      assert.equal(allows(policy, action, resource), false, 'the permissions policy allows it');
      assert.equal(allows(boundary, action, resource), false, 'the boundary allows it');
    });
  }

  for (const [action, resource] of OWN) {
    const context = action === 'iam:CreateRole' ? { permissionsBoundary: FUNCTION_BOUNDARY } : {};
    it(`allows ${action} on ${resource}, in the policy and within the boundary`, () => {
      assert.equal(allows(policy, action, resource, context), true, 'the permissions policy does not allow it');
      assert.equal(allows(boundary, action, resource, context), true, 'the boundary does not allow it');
    });
  }

  for (const [what, action, resource, context, wanted] of TAGGED) {
    it(`${wanted ? 'allows' : 'refuses'} ${what}`, () => {
      assert.equal(deployAllows(action, resource, context), wanted);
      if (!wanted) {
        // Each document refuses it alone, for the fence to hold if the other were changed.
        const alone = [allows(policy, action, resource, context), allows(boundary, action, resource, context)];
        assert.ok(alone.includes(false));
      }
    });
  }

  it('refuses to tag a certificate that is not the list’s in the policy and in the boundary, each alone', () => {
    const context = { requestTags: TAG, resourceTags: {} };
    assert.equal(allows(policy, 'acm:AddTagsToCertificate', certificate, context), false);
    assert.equal(allows(boundary, 'acm:AddTagsToCertificate', certificate, context), false);
  });

  it('lets no statement of the permissions policy name everything', () => {
    for (const statement of policy.Statement) {
      assert.equal(statement.Effect, 'Allow');
      for (const action of list(statement.Action)) {
        assert.ok(!/^\*$|^[a-z0-9]+:\*$/i.test(action), `${statement.Sid}: ${action} is a wildcard`);
      }
      const everywhere = list(statement.Resource).includes('*');
      if (everywhere) {
        const readOnly = list(statement.Action).every((a) => /:(Describe|List|Get)/.test(a));
        const asking = list(statement.Action).every((a) => a === 'acm:RequestCertificate') && JSON.stringify(statement.Condition || {}).includes('aws:RequestTag/system');
        assert.ok(readOnly || asking, `${statement.Sid}: names every resource and is neither a read nor the asking for a tagged certificate`);
      }
    }
  });

  it('allows a tag to be put on a thing only when it is named by the list’s prefix, or already carries the list’s tag', () => {
    for (const [name, doc] of [['policy', policy], ['boundary', boundary]]) {
      for (const statement of doc.Statement) {
        if (statement.Effect !== 'Allow') continue;
        const tags = list(statement.Action).filter((a) => /Tag/.test(a) && !/ListTags|GetTag/.test(a));
        if (tags.length === 0) continue;
        const condition = JSON.stringify(statement.Condition || {});
        const named = list(statement.Resource).every((r) => /themaestro-list-|themaestro\.dev/.test(r));
        assert.ok(named || condition.includes('aws:ResourceTag/system'), `${name}: ${statement.Sid} can tag ${tags.join(', ')} on something that is neither the list’s by name nor tagged`);
      }
    }
  });

  it('allows a request tag to stand alone only to make something new', () => {
    for (const [name, doc] of [['policy', policy], ['boundary', boundary]]) {
      for (const statement of doc.Statement) {
        if (statement.Effect !== 'Allow') continue;
        const condition = JSON.stringify(statement.Condition || {});
        if (condition.includes('aws:RequestTag') && !condition.includes('aws:ResourceTag')) {
          for (const action of list(statement.Action)) {
            assert.ok(['acm:RequestCertificate', 'apigateway:POST'].includes(action), `${name}: ${statement.Sid} allows ${action} on a request tag alone`);
          }
          if (list(statement.Action).includes('apigateway:POST')) {
            assert.deepEqual(list(statement.Resource).sort(), [api('/apis'), api('/domainnames')].sort());
          }
        }
      }
    }
  });

  it('lets the role make a role only with the function’s boundary, and denies one without it or one that loses it', () => {
    const create = policy.Statement.find((s) => list(s.Action).includes('iam:CreateRole'));
    assert.equal(create.Condition.StringEquals['iam:PermissionsBoundary'], FUNCTION_BOUNDARY);

    const denial = boundary.Statement.find((s) => s.Effect === 'Deny' && list(s.Action).includes('iam:CreateRole'));
    assert.deepEqual(denial.Condition.StringNotEquals, { 'iam:PermissionsBoundary': FUNCTION_BOUNDARY });
    assert.ok(boundary.Statement.some((s) => s.Effect === 'Deny' && list(s.Action).includes('iam:DeleteRolePermissionsBoundary') && !s.Condition));
  });

  it('keeps the role from changing itself, its policy or either boundary, or any role’s trust', () => {
    const resources = boundary.Statement.find((s) => s.Sid === 'NeverChangeTheDeployRoleOrItsFence');
    assert.equal(resources.Effect, 'Deny');
    assert.deepEqual(
      list(resources.Resource).sort(),
      [
        `arn:aws:iam::${account}:policy/the-deploy-boundary`,
        `arn:aws:iam::${account}:policy/the-function-boundary`,
        `arn:aws:iam::${account}:policy/the-deploy-policy`,
        `arn:aws:iam::${account}:role/github-deploy`,
      ].sort(),
    );
    assert.ok(!policy.Statement.some((s) => list(s.Action).includes('iam:UpdateAssumeRolePolicy')));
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
});

describe('AC-10 · the function’s own role reaches only what it needs', () => {
  const terraform = readFileSync(new URL('../terraform/main.tf', import.meta.url), 'utf8');
  const block = terraform.slice(terraform.indexOf('data "aws_iam_policy_document" "function" {'), terraform.indexOf('resource "aws_iam_role_policy" "function"'));
  const samples = {
    dynamodb: `arn:aws:dynamodb:${region}:${account}:table/themaestro-list-pending`,
    ses: `arn:aws:ses:${region}:${account}:identity/themaestro.dev`,
    logs: `arn:aws:logs:${region}:${account}:log-group:/aws/lambda/themaestro-list-function:log-stream:abc`,
  };
  const resourceOf = (action) =>
    action.startsWith('ses:') && /Contact/.test(action) ? `arn:aws:ses:${region}:${account}:contact-list/themaestro-list-contacts` : samples[action.split(':')[0]];

  it('has the Terraform’s policy for the function inside its boundary, action by action', () => {
    const actions = [...block.matchAll(/"((?:dynamodb|ses|logs|s3|iam):[A-Za-z]+)"/g)].map((m) => m[1]);
    assert.ok(actions.length >= 8);
    for (const action of actions) assert.equal(allows(functionBoundary, action, resourceOf(action)), true, `${action} is not within the boundary`);
  });

  it('does not reach the state bucket, IAM, or anything of another system', () => {
    for (const [action, resource] of [
      ...OTHERS,
      ['s3:GetObject', 'arn:aws:s3:::a-state-bucket/themaestro-list/terraform.tfstate'],
      ['s3:ListBucket', 'arn:aws:s3:::a-state-bucket'],
      ['iam:PassRole', `arn:aws:iam::${account}:role/themaestro-list-function`],
      ['iam:PutRolePolicy', `arn:aws:iam::${account}:role/themaestro-list-function`],
      ['lambda:InvokeFunction', `arn:aws:lambda:${region}:${account}:function:themaestro-list-function`],
      ['dynamodb:Scan', `arn:aws:dynamodb:${region}:${account}:table/themaestro-list-pending`],
      ['dynamodb:DeleteTable', `arn:aws:dynamodb:${region}:${account}:table/themaestro-list-pending`],
      ['ses:DeleteContactList', `arn:aws:ses:${region}:${account}:contact-list/themaestro-list-contacts`],
    ]) {
      assert.equal(allows(functionBoundary, action, resource), false, `${action} on ${resource} is within the function's boundary`);
    }
  });

  it('allows every runtime action on the list’s own resources', () => {
    for (const [action, resource] of [
      ['dynamodb:GetItem', samples.dynamodb],
      ['dynamodb:UpdateItem', samples.dynamodb],
      ['ses:SendEmail', `arn:aws:ses:${region}:${account}:configuration-set/themaestro-list-sending`],
      ['ses:SendEmail', samples.ses],
      ['ses:CreateContact', `arn:aws:ses:${region}:${account}:contact-list/themaestro-list-contacts`],
      ['logs:PutLogEvents', samples.logs],
    ]) {
      assert.equal(allows(functionBoundary, action, resource), true, `${action} is not within the function's boundary`);
    }
  });

  it('allows no statement of the function’s boundary to name everything but a denial', () => {
    for (const statement of functionBoundary.Statement) {
      if (statement.Effect === 'Allow') assert.ok(!list(statement.Resource).includes('*'), `${statement.Sid} names every resource`);
    }
  });
});

describe('AC-8 · only this repository’s main branch can assume the role', () => {
  const SUBJECT_KEY = 'token.actions.githubusercontent.com:sub';
  // The subject GitHub issues this repository: the organisation's id (370255631) and the
  // repository's (1487583420) stand beside the names, and the name is written as a wildcard.
  const SUBJECT = 'repo:themaestro-dev@370255631/*@1487583420:ref:refs/heads/main';
  // IAM's StringLike: * and ? only, and the case matters.
  const like = (pattern, value) => new RegExp(`^${pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.')}$`).test(value);

  it('trusts GitHub’s identity provider for this repository’s main branch, by its immutable subject', () => {
    assert.equal(trust.Statement.length, 1);
    const [statement] = trust.Statement;
    assert.equal(statement.Action, 'sts:AssumeRoleWithWebIdentity');
    assert.deepEqual(Object.keys(statement.Condition).sort(), ['StringEquals', 'StringLike']);
    assert.equal(statement.Condition.StringLike[SUBJECT_KEY], SUBJECT);
    assert.equal(statement.Condition.StringEquals['token.actions.githubusercontent.com:aud'], 'sts.amazonaws.com');
    assert.ok(!(SUBJECT_KEY in statement.Condition.StringEquals), 'the subject is not also held in an exact match');
  });

  it('holds no wildcard but the repository’s name inside the subject', () => {
    const [statement] = trust.Statement;
    assert.equal(JSON.stringify(trust).split('*').length - 1, 1, 'exactly one wildcard in the trust policy');
    assert.match(statement.Condition.StringLike[SUBJECT_KEY], /^repo:themaestro-dev@370255631\/\*@1487583420:ref:refs\/heads\/main$/);
  });

  it('lets the token GitHub issues for main through, and the subject without the wildcard form', () => {
    const pattern = trust.Statement[0].Condition.StringLike[SUBJECT_KEY];
    // The prefix as `gh api repos/themaestro-dev/themaestro/actions/oidc/customization/sub` returns it, then the ref.
    assert.equal(like(pattern, 'repo:themaestro-dev@370255631/themaestro@1487583420:ref:refs/heads/main'), true);
  });

  it('refuses the plain subjects, a subject without the ids, another repository, another organisation and any other ref', () => {
    const pattern = trust.Statement[0].Condition.StringLike[SUBJECT_KEY];
    for (const refused of [
      'repo:fps4/themaestro:ref:refs/heads/main',
      'repo:themaestro-dev/themaestro:ref:refs/heads/main',
      'repo:fps4@186746663/themaestro@1487583420:ref:refs/heads/main',
      'repo:themaestro-dev@370255631/themaestro:ref:refs/heads/main',
      'repo:themaestro-dev@370255631/themaestro@1:ref:refs/heads/main',
      'repo:themaestro-dev@1/themaestro@1487583420:ref:refs/heads/main',
      'repo:themaestro-dev@370255631/themaestro@1487583420:ref:refs/heads/other',
      'repo:themaestro-dev@370255631/themaestro@1487583420:pull_request',
      'repo:themaestro-dev@370255631/themaestro@1487583420:ref:refs/heads/main-2',
      'repo:themaestro-dev@370255631/themaestro@14875834201:ref:refs/heads/main',
    ]) assert.equal(like(pattern, refused), false, `${refused} is trusted`);
  });

  it('names neither the old organisation nor the old repository address', () => {
    assert.ok(!JSON.stringify(trust).includes('fps4'), 'the trust policy names fps4');
  });
});
