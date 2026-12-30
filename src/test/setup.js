// Fichier exécuté avant chaque fichier de test.
// Ajoute des vérifications pratiques comme expect(element).toBeInTheDocument().
import '@testing-library/jest-dom/vitest';
// Charge la configuration de traduction (anglais par défaut) pour tous les tests.
import '../i18n';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// Vide la page après chaque test : sinon les composants rendus s'accumulent
// (le nettoyage automatique de Testing Library exige globals: true).
afterEach(() => {
    cleanup();
});
