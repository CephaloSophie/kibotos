import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { IDLE_SEQUENCE, globalKeyAction, isTypingTarget, menuStep, sequenceStep } from '../../src/app/core/navigation/domain/nav-keys';

const free = { typing: false, modal: false, defaultPrevented: false };

describe('raccourcis clavier', () => {
  it('ne prennent jamais une lettre à un champ de saisie', () => {
    assert.ok(isTypingTarget({ tagName: 'input', type: 'text' }));
    assert.ok(!isTypingTarget({ tagName: 'input', type: 'checkbox' }));
    assert.equal(globalKeyAction({ key: '/' }, { ...free, typing: true }), null);
    assert.equal(globalKeyAction({ key: 'k', ctrlKey: true }, { ...free, typing: true }), 'search');
  });

  it('laissent le clavier à une fenêtre ouverte et à la page', () => {
    assert.equal(globalKeyAction({ key: '?' }, { ...free, modal: true }), null);
    assert.equal(globalKeyAction({ key: '?' }, { ...free, defaultPrevented: true }), null);
    assert.equal(globalKeyAction({ key: '®', code: 'KeyR', altKey: true }, free), 'mega');
  });

  it('G puis une lettre ouvre une page, tant que la seconde touche vient vite', () => {
    const pages = new Map([['g s', 'series']]);
    const armed = sequenceStep(IDLE_SEQUENCE, 'g', 0, pages).state;
    assert.deepEqual(sequenceStep(armed, 's', 900, pages).hit, { type: 'entry', id: 'series' });
    assert.deepEqual(sequenceStep(armed, '3', 900, pages).hit, { type: 'favorite', n: 3 });
    assert.equal(sequenceStep(armed, 's', 1200, pages).hit, null);
  });

  it('un menu tourne en boucle', () => {
    assert.equal(menuStep(3, 2, 'ArrowDown'), 0);
    assert.equal(menuStep(3, 0, 'ArrowUp'), 2);
    assert.equal(menuStep(0, 0, 'ArrowDown'), null);
  });
});
