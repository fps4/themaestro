// The Terraform, read as text: what a test can say about it without an account.

import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { describe, it } from 'node:test';

import { createLogger } from '../src/log.mjs';

const dir = new URL('../terraform/', import.meta.url);
const sources = Object.fromEntries(readdirSync(dir).filter((name) => name.endsWith('.tf')).map((name) => [name, readFileSync(new URL(name, dir), 'utf8')]));
const all = Object.values(sources).join('\n');
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

// Each resource, by type and name, with its text.
function resources() {
  const found = [];
  for (const match of all.matchAll(/^resource "(\w+)" "(\w+)" \{\n([\s\S]*?)^\}/gm)) {
    found.push({ type: match[1], name: match[2], body: match[3] });
  }
  return found;
}

// What each kind of resource is called, by the attribute that names it.
const NAMED = {
  aws_sesv2_contact_list: 'contact_list_name',
  aws_sesv2_configuration_set: 'configuration_set_name',
  aws_dynamodb_table: 'name',
  aws_iam_role: 'name',
  aws_iam_role_policy: 'name',
  aws_lambda_function: 'function_name',
  aws_lambda_permission: 'statement_id',
  aws_cloudwatch_log_group: 'name',
  aws_apigatewayv2_api: 'name',
  aws_sns_topic: 'name',
  aws_cloudwatch_log_metric_filter: 'name',
  aws_cloudwatch_metric_alarm: 'alarm_name',
};

// What has no name of its own to give, and why.
const EXEMPT = {
  aws_sesv2_email_identity: 'SES names an identity by its domain',
  aws_sesv2_email_identity_mail_from_attributes: 'settings of the identity',
  aws_acm_certificate: 'a certificate has no name; it is named by its domain and carries the tag',
  aws_acm_certificate_validation: 'waits for the certificate; makes nothing',
  aws_apigatewayv2_integration: 'part of the API, with no name',
  aws_apigatewayv2_route: 'part of the API, with no name',
  aws_apigatewayv2_stage: 'the API’s default stage',
  aws_apigatewayv2_domain_name: 'named by the domain',
  aws_apigatewayv2_api_mapping: 'joins the domain to the API',
  aws_sns_topic_subscription: 'part of the topic, with no name',
  random_password: 'held in the state only',
};

describe('AC-10 · every resource the list makes carries the list’s prefix and tag', () => {
  it('has one prefix, and tags everything that can be tagged by default', () => {
    assert.match(sources['main.tf'], /prefix = "themaestro-list"/);
    assert.match(sources['versions.tf'], /default_tags \{\s+tags = \{\s+system = local\.prefix\s+\}\s+\}/);
  });

  it('names every resource, but the few that cannot be named, with the prefix', () => {
    const found = resources();
    assert.ok(found.length >= 20);
    for (const { type, name, body } of found) {
      if (type in EXEMPT) continue;
      assert.ok(type in NAMED, `${type}.${name} is neither named by the prefix nor listed as one that cannot be`);
      const attribute = NAMED[type];
      assert.match(
        body,
        new RegExp(`^\\s+${attribute}\\s+=\\s+"(/aws/lambda/)?\\$\\{local\\.prefix\\}-`, 'm'),
        `${type}.${name}: ${attribute} does not begin with the prefix`,
      );
    }
  });

  it('makes no role but the function’s, and no boundary, and never the deploy role', () => {
    const roles = resources().filter(({ type }) => /^aws_iam_(?!role_policy$)/.test(type));
    assert.deepEqual(roles.map(({ type, name }) => `${type}.${name}`), ['aws_iam_role.function']);
    assert.match(roles[0].body, /permissions_boundary\s+=\s+var\.permissions_boundary_arn/);
    assert.ok(!/aws_iam_openid_connect_provider|aws_iam_policy"|aws_iam_user|aws_iam_access_key|aws_iam_role_policy_attachment/.test(all));
  });

  it('holds nothing about the account', () => {
    assert.ok(!/\b\d{12}\b/.test(all));
    assert.ok(!/arn:aws:[a-z0-9-]*:[a-z0-9-]*:\d/.test(all));
    const backend = sources['versions.tf'].match(/backend "s3" \{([\s\S]*?)\n  \}/)[1];
    assert.ok(!/bucket|region|role_arn|profile/.test(backend), 'the bucket and region are given at init');
  });

  it('is kept in an EU region by default', () => {
    assert.match(sources['variables.tf'], /default\s+=\s+"eu-central-1"/);
    assert.match(sources['variables.tf'], /startswith\(var\.region, "eu-"\)/);
  });
});

describe('what the Terraform sets and the function needs agree', () => {
  it('sets every environment variable the function requires', () => {
    const config = read('../src/config.mjs');
    const needed = [...config.matchAll(/need\(env, '([A-Z_]+)'\)/g)].map((m) => m[1]);
    assert.ok(needed.length >= 7);
    const environment = sources['main.tf'].match(/environment \{\s+variables = \{([\s\S]*?)\}\s+\}/)[1];
    for (const name of needed) assert.match(environment, new RegExp(`^\\s+${name}\\s+=`, 'm'), `${name} is not set`);
  });

  it('answers the routes the function serves, and no others', () => {
    const routes = sources['main.tf'].match(/toset\(\[(.+?)\]\)/)[1].match(/"([^"]+)"/g).map((s) => s.slice(1, -1));
    assert.deepEqual(routes.sort(), ['GET /confirm', 'GET /leave', 'POST /confirm', 'POST /leave', 'POST /subscribe']);
    const app = read('../src/app.mjs');
    for (const route of routes) {
      const [method, path] = route.split(' ');
      assert.ok(app.includes(`method === '${method}' && path === '${path}'`), `${route} is not served`);
    }
  });

  it('uses a table key and time to live attribute that the function writes', () => {
    assert.match(sources['main.tf'], /hash_key\s+=\s+"pk"/);
    assert.match(sources['main.tf'], /ttl \{\s+attribute_name = "ttl"\s+enabled\s+=\s+true/);
    const aws = read('../src/aws.mjs');
    assert.ok(aws.includes('ttl: { N:'));
    assert.ok(aws.includes('pk: { S:'));
  });
});

describe('AC-2 · an address never confirmed is forgotten after seven days', () => {
  it('has the table delete expired items, and the function sets the expiry to seven days', () => {
    assert.match(sources['main.tf'], /ttl \{\s+attribute_name = "ttl"\s+enabled\s+=\s+true/);
    assert.match(read('../src/config.mjs'), /CONFIRM_SECONDS = 7 \* DAY/);
  });
});

describe('AC-6 · SES suppresses an address that bounces or complains', () => {
  it('turns both suppression reasons on in the set every message goes through', () => {
    assert.match(sources['main.tf'], /suppression_options \{\s+suppressed_reasons = \["BOUNCE", "COMPLAINT"\]/);
    assert.match(sources['main.tf'], /CONFIGURATION_SET\s+=\s+aws_sesv2_configuration_set\.sending\.configuration_set_name/);
  });
});

// What Lambda makes of a line in its JSON log format: an object of its own, whose "level" is the
// console method's and whose "message" is the line. (Its text format puts a prefix before the line
// instead, which no JSON filter matches.)
function lambdaLine(line, level) {
  return JSON.stringify({ timestamp: '2026-12-07T12:00:00.000Z', level: level.toUpperCase(), message: line, requestId: 'abc' });
}

// A metric filter pattern of the two shapes the Terraform uses, read from the Terraform itself.
function filterMatches(pattern, text) {
  const record = JSON.parse(text);
  const wild = (value, wanted) => new RegExp(`^${wanted.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`).test(String(value));
  const terms = [...pattern.matchAll(/\$\.(\w+) = "([^"]*)"/g)];
  assert.ok(terms.length > 0, `cannot read the pattern ${pattern}`);
  return terms.every(([, field, wanted]) => field in record && wild(record[field], wanted));
}

function patternOf(name) {
  const body = resources().find(({ type, name: n }) => type === 'aws_cloudwatch_log_metric_filter' && n === name).body;
  return body.match(/pattern\s+=\s+"(.*)"\n/)[1].replace(/\\"/g, '"');
}

describe('AC-9 · an alarm reaches the architect', () => {
  it('has the function log in JSON, so that the filters can read each line', () => {
    assert.match(sources['main.tf'], /logging_config \{[^}]*log_format\s+=\s+"JSON"/);
  });

  it('matches a failure as the function writes it, and nothing else, with the logged-error filter', () => {
    const lines = [];
    const log = createLogger((line, level) => lines.push(lambdaLine(line, level)));
    log('error', 'failed', { route: 'POST /subscribe', error: 'MessageRejected', message: 'refused' });
    log('warn', 'daily_cap_reached', { cap: 200 });
    log('info', 'confirmation_sent', { who: 'abcd1234' });

    const pattern = patternOf('errors');
    assert.deepEqual(lines.map((line) => filterMatches(pattern, line)), [true, false, false]);
  });

  it('matches the day’s cap being reached, as the function writes it, with the cap filter', () => {
    const lines = [];
    const log = createLogger((line, level) => lines.push(lambdaLine(line, level)));
    log('error', 'failed', { error: 'X' });
    log('warn', 'daily_cap_reached', { cap: 200 });
    log('info', 'confirmation_sent', { who: 'abcd1234' });

    const pattern = patternOf('cap_reached');
    assert.deepEqual(lines.map((line) => filterMatches(pattern, line)), [false, true, false]);
  });

  it('would not match in the default text format, which is why the format is set', () => {
    const lines = [];
    createLogger((line) => lines.push(line))('error', 'failed');
    const textLine = `2026-12-07T12:00:00.000Z\tabc\tERROR\t${lines[0]}`;
    assert.throws(() => JSON.parse(textLine));
  });

  it('alarms on a logged failure, on the cap, and on a failing function, to a topic with an email subscription', () => {
    const alarms = resources().filter(({ type }) => type === 'aws_cloudwatch_metric_alarm');
    assert.equal(alarms.length, 3);
    for (const { body } of alarms) {
      assert.match(body, /alarm_actions\s+=\s+\[aws_sns_topic\.alarms\.arn\]/);
      assert.match(body, /threshold\s+=\s+1/);
    }
    assert.match(sources['main.tf'], /protocol\s+=\s+"email"/);
    assert.match(sources['main.tf'], /endpoint\s+=\s+var\.alarm_email/);
  });
});

describe('a cap on the day', () => {
  it('is a variable with a low default, which the function is given', () => {
    assert.match(sources['variables.tf'], /variable "daily_cap" \{[\s\S]*?default\s+=\s+200/);
    assert.match(sources['main.tf'], /DAILY_CAP\s+=\s+tostring\(var\.daily_cap\)/);
  });
});

describe('the function’s role', () => {
  it('can be assumed by the Lambda service and by nothing else', () => {
    const block = sources['main.tf'].match(/data "aws_iam_policy_document" "function_assume" \{([\s\S]*?)\n\}/)[1];
    assert.deepEqual([...block.matchAll(/identifiers\s+=\s+\[([^\]]*)\]/g)].map((m) => m[1].trim()), ['"lambda.amazonaws.com"']);
    assert.equal([...block.matchAll(/principals \{/g)].length, 1);
    assert.match(block, /type\s+=\s+"Service"/);
    const role = resources().find(({ type }) => type === 'aws_iam_role').body;
    assert.match(role, /assume_role_policy\s+=\s+data\.aws_iam_policy_document\.function_assume\.json/);
  });

  it('has a policy that does not reach the state, IAM or any other service', () => {
    const block = sources['main.tf'].slice(sources['main.tf'].indexOf('data "aws_iam_policy_document" "function" {'), sources['main.tf'].indexOf('resource "aws_iam_role_policy" "function"'));
    const actions = [...block.matchAll(/"([a-z0-9]+:[A-Za-z*]+)"/g)].map((m) => m[1]);
    assert.ok(actions.length >= 8);
    for (const action of actions) assert.match(action, /^(dynamodb|ses|logs):/, `${action} is not a runtime action`);
    assert.ok(!/\*/.test(actions.join('')));
  });
});

describe('the outputs print nothing about the account, since a deploy’s log is public', () => {
  it('names no ARN and no account in an output', () => {
    assert.ok(!/\barn\b|account|caller_identity/i.test(sources['outputs.tf'].replace(/# .*/g, '')));
  });
});

describe('SES stays on the Essentials plan', () => {
  it('turns on nothing that needs another plan or a dedicated address', () => {
    assert.ok(!/vdm|dedicated|aws_sesv2_account|archiving/i.test(all.replace(/# .*/g, '')));
  });
});

describe('the address attaches in two steps, since a certificate waits for DNS added by hand', () => {
  it('waits for the certificate, and attaches the address, only once told to', () => {
    for (const type of ['aws_acm_certificate_validation', 'aws_apigatewayv2_domain_name', 'aws_apigatewayv2_api_mapping']) {
      const { body } = resources().find((r) => r.type === type);
      assert.match(body, /count\s+=\s+var\.attach_domain \? 1 : 0/, `${type} is not held back`);
    }
    assert.match(sources['variables.tf'], /variable "attach_domain" \{[\s\S]*?default\s+=\s+false/);
  });

  it('outputs every DNS record to add by hand', () => {
    for (const purpose of ['Certificate', 'The list\'s address', 'DKIM', 'Mail-from', 'SPF', 'DMARC']) {
      assert.ok(sources['outputs.tf'].includes(purpose), `no record for ${purpose}`);
    }
  });
});
