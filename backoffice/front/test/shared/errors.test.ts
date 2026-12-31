import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { describeError } from '../../src/app/shared/services/dialog-errors.ts';

describe('lire une erreur', () => {
  it('garde le message du serveur, et explique le code', () => {
    const { message, details } = describeError({ status: 409, message: 'Http failure response for /x', error: { error: 'Déjà pris' } });
    assert.equal(message, 'Déjà pris');
    assert.deepEqual(details, [{ label: 'HTTP 409', text: 'Conflit : la ressource a changé ou existe déjà', tone: 'warning' }]);
  });

  it('dit où se trouve chaque problème', () => {
    const { details } = describeError({ error: { error: 'Invalide', details: ['simple', { path: ['offres', 2], message: 'Prix manquant', level: 'warning' }] } });
    assert.deepEqual(details, [
      { text: 'simple', tone: 'error' },
      { label: 'offres.2', text: 'Prix manquant', tone: 'warning' },
    ]);
  });

  it('tait le message d\'Angular quand le serveur ne répond pas', () => {
    const { message, details, technical } = describeError({ status: 0, message: 'Http failure response for /api', url: '/api' }, 'Raté.');
    assert.equal(message, 'Raté.');
    assert.equal(details[0]?.tone, 'error');
    assert.equal(technical, '/api');
  });

  it('accepte un texte, une Error, ou rien', () => {
    assert.equal(describeError('Trop long').message, 'Trop long');
    assert.equal(describeError(new Error('Cassé')).message, 'Cassé');
    assert.equal(describeError(undefined, 'Raté.').message, 'Raté.');
  });
});
