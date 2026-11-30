import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium, expect } from '@playwright/test';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { initializeApp, deleteApp } from 'firebase/app';
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';

const projectId = 'demo-reportacampus-auth';
const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099';
const base = 'http://127.0.0.1:8100';
const test = await initializeTestEnvironment({
    projectId,
    firestore: { rules: await readFile('firestore.rules', 'utf8') }
});
const fixtureApps = [];
let browser;
let server;

async function fixture(name, role) {
    const app = initializeApp({ projectId, apiKey: 'demo-emulator' }, name);
    fixtureApps.push(app);
    const auth = getAuth(app);
    connectAuthEmulator(auth, 'http://' + authHost, { disableWarnings: true });
    const email = name + '@example.test';
    const password = randomBytes(24).toString('hex');
    const result = await createUserWithEmailAndPassword(auth, email, password);
    await test.withSecurityRulesDisabled(async context => {
        const db = context.firestore();
        await setDoc(doc(db, 'usuarios', result.user.uid), {
            nombre: name, correo: email, rol: role, fechaRegistro: new Date()
        });
    });
    return { email, password };
}

const firebaseModule = await readFile('public/js/firebase.js', 'utf8');
const originalImport = "import { firebaseConfig } from './firebase-config.js';";
if (!firebaseModule.includes(originalImport)) throw new Error('No se pudo identificar firebase-config.js');
const emulatorModule = firebaseModule.replace(originalImport, `
import { connectFirestoreEmulator } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';
import { connectAuthEmulator } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js';
const firebaseConfig = { projectId: '${projectId}', apiKey: 'demo-emulator' };
`) + `
connectFirestoreEmulator(db, '127.0.0.1', 8080);
connectAuthEmulator(auth, 'http://${authHost}', { disableWarnings: true });
`;

async function newPage() {
    const context = await browser.newContext();
    await context.route('**/js/firebase.js', route => route.fulfill({
        contentType: 'text/javascript', body: emulatorModule
    }));
    const page = await context.newPage();
    page.on('pageerror', error => console.log('ERROR DE PÁGINA:', error.message));
    return page;
}

async function submitLogin(page, credentials) {
    await page.locator('#correo').fill(credentials.email);
    await page.locator('#password').fill(credentials.password);
    await page.locator('#btn-submit').click();
}

async function login(page, credentials) {
    await page.goto(base + '/login.html');
    await submitLogin(page, credentials);
    await expect(page).toHaveURL(/\/incidencias\.html$/, { timeout: 15000 });
}

try {
    const reportante = await fixture('reportante', 'reportante');
    const responsable = await fixture('responsable', 'responsable');
    const admin = await fixture('administrador', 'admin');
    await test.withSecurityRulesDisabled(async context => {
        const db = context.firestore();
        await Promise.all([
            setDoc(doc(db, 'categorias', 'iluminacion'), { nombre: 'Iluminación' }),
            setDoc(doc(db, 'edificios', 'edificio-a'), { nombre: 'Edificio A', aulas: ['A1'] })
        ]);
    });
    server = spawn('python3', ['-m', 'http.server', '8100', '--bind', '127.0.0.1', '--directory', 'public'],
        { stdio: 'ignore' });
    for (let attempts = 0; ; attempts += 1) {
        try {
            await fetch(base);
            break;
        } catch (error) {
            if (attempts === 20) throw error;
            await delay(200);
        }
    }
    browser = await chromium.launch({ headless: true });
    const page = await newPage();
    await page.goto(base + '/reportar.html');
    await expect(page).toHaveURL(/\/login\.html$/, { timeout: 15000 });
    await page.goto(base + '/admin.html');
    await expect(page).toHaveURL(/\/login\.html$/, { timeout: 15000 });
    console.log('OK navegador 01 Visitante redirigido al login desde reportar y administrar');

    await submitLogin(page, { email: reportante.email, password: randomBytes(24).toString('hex') });
    await expect(page.locator('#alert-error')).toContainText('Correo o contraseña incorrectos');
    await expect(page.locator('#btn-submit')).toBeEnabled();
    console.log('OK navegador 02 Credenciales incorrectas muestran el mensaje y reactivan el botón');

    await submitLogin(page, reportante);
    await expect(page).toHaveURL(/\/incidencias\.html$/, { timeout: 15000 });
    await page.goto(base + '/admin.html');
    await expect(page).toHaveURL(/\/index\.html$/, { timeout: 15000 });
    console.log('OK navegador 03 El reportante inicia sesión y queda fuera de administración');

    await page.goto(base + '/reportar.html');
    await expect(page.locator('#form-reporte')).toBeVisible({ timeout: 15000 });
    await page.locator('#btn-submit').click();
    await expect(page.locator('#titulo')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#error-alert')).toBeVisible();
    console.log('OK navegador 04 El formulario muestra errores visibles por campo');

    const titulo = 'Luminaria del pasillo apagada';
    const descripcion = 'El letrero <b>Salida</b> está oscuro por la falla de la luminaria.';
    await page.locator('#titulo').fill(titulo);
    await page.locator('#categoriaId').selectOption('iluminacion');
    await page.locator('#edificioId').selectOption('edificio-a');
    await page.locator('#aula').fill('A1');
    await page.locator('#descripcion').fill(descripcion);
    await page.locator('#btn-submit').click();
    await expect(page.locator('#success-alert')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('#folio-generado')).toHaveText(/RC-\d{4}-0001/);
    const folio = await page.locator('#folio-generado').textContent();
    await page.locator('#success-detail').click();
    await expect(page.locator('[data-historial] [data-comentario]')).toHaveCount(1, { timeout: 15000 });
    const detailUrl = page.url();
    await page.reload();
    await expect(page.locator('[data-folio]')).toHaveText(folio);
    await expect(page.locator('[data-titulo]')).toHaveText(titulo);
    await expect(page.locator('[data-descripcion]')).toHaveText(descripcion);
    await expect(page.locator('[data-historial] [data-comentario]')).toHaveCount(1);
    await expect(page.locator('#form-actualizar-estado')).toBeHidden();
    console.log('OK navegador 05 Alta, folio e historial siguen visibles al recargar; HTML se muestra como texto');

    const staffPage = await newPage();
    await login(staffPage, responsable);
    await staffPage.goto(base + '/admin.html');
    await expect(staffPage).toHaveURL(/\/index\.html$/, { timeout: 15000 });
    await staffPage.goto(detailUrl);
    await expect(staffPage.locator('#form-actualizar-estado')).toBeVisible({ timeout: 15000 });
    console.log('OK navegador 06 Responsable ve acciones de seguimiento y queda fuera de administración');

    const adminPage = await newPage();
    await login(adminPage, admin);
    await adminPage.goto(base + '/admin.html');
    await expect(adminPage.locator('#contenido-admin')).toBeVisible({ timeout: 15000 });
    await expect(adminPage.locator('#tabla-usuarios')).toContainText(reportante.email);
    console.log('OK navegador 07 Admin abre el panel y puede consultar usuarios');
} finally {
    await browser?.close();
    server?.kill();
    await Promise.all(fixtureApps.map(deleteApp));
    await test.cleanup();
}
