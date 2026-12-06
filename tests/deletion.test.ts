import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const deletion = require('../assets/deletion.js');

test('validateDeletionForm rejects empty account identifier and unchecked confirmation', () => {
  const result = deletion.validateDeletionForm({
    accountIdentifier: '   ',
    confirmed: false,
  });

  assert.equal(result.valid, false);
  assert.ok(result.errors.accountIdentifier);
  assert.ok(result.errors.confirmed);
});

test('validateDeletionForm rejects invalid email format when @ is present', () => {
  const result = deletion.validateDeletionForm({
    accountIdentifier: 'usuario@invalido',
    confirmed: true,
  });

  assert.equal(result.valid, false);
  assert.ok(result.errors.accountIdentifier);
  assert.equal(result.errors.confirmed, undefined);
});

test('validateDeletionForm accepts valid email or username with confirmation checked', () => {
  const emailResult = deletion.validateDeletionForm({
    accountIdentifier: 'leitor@bibliaone.com',
    confirmed: true,
  });
  assert.equal(emailResult.valid, true);
  assert.deepEqual(emailResult.errors, {});

  const usernameResult = deletion.validateDeletionForm({
    accountIdentifier: 'joao_silva',
    confirmed: true,
  });
  assert.equal(usernameResult.valid, true);
  assert.deepEqual(usernameResult.errors, {});
});

test('formatDeletionRequest includes app metadata, package ID, developer, and user data', () => {
  const body = deletion.formatDeletionRequest({
    accountIdentifier: 'maria@exemplo.pt',
    reason: 'privacidade',
    dateString: '2026-12-06',
  });

  assert.match(body, /Biblia One: A Palavra de Deus/);
  assert.match(body, /com\.bibleaone\.aoa/);
  assert.match(body, /QQ Dev Studio/);
  assert.match(body, /maria@exemplo\.pt/);
  assert.match(body, /Preocupações com privacidade ou proteção de dados/);
  assert.match(body, /2026-12-06/);
  assert.match(body, /até 7 dias úteis/);
});

test('buildMailtoUrl points to bibliaoneapp@gmail.com with exact prefilled subject and body', () => {
  const url = deletion.buildMailtoUrl({
    accountIdentifier: 'carlos@exemplo.com',
    reason: 'nao_uso',
    dateString: '2026-12-06',
  });

  assert.ok(url.startsWith('mailto:bibliaoneapp@gmail.com?'));
  assert.ok(
    url.includes(
      'subject=' + encodeURIComponent('Pedido de Exclusão de Conta - Biblia One: A Palavra de Deus')
    )
  );
  assert.ok(url.includes(encodeURIComponent('carlos@exemplo.com')));
});
