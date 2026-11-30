import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { initializeApp, deleteApp } from 'firebase/app';
import {
    connectAuthEmulator, createUserWithEmailAndPassword, getAuth,
    signInWithEmailAndPassword, signOut
} from 'firebase/auth';
import {
    connectFirestoreEmulator, doc, getDocFromServer, getFirestore, serverTimestamp,
    setDoc, updateDoc, writeBatch
} from 'firebase/firestore';

const projectId = 'demo-reportacampus-auth';
const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099';
const test = await initializeTestEnvironment({
    projectId,
    firestore: { rules: await readFile('firestore.rules', 'utf8') }
});
const apps = [];

async function account(name) {
    const app = initializeApp({ projectId, apiKey: 'demo-emulator' }, name);
    apps.push(app);
    const auth = getAuth(app);
    connectAuthEmulator(auth, 'http://' + authHost, { disableWarnings: true });
    const db = getFirestore(app);
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
    const email = name + '@example.test';
    const password = randomBytes(24).toString('hex');
    const result = await createUserWithEmailAndPassword(auth, email, password);
    const uid = result.user.uid;
    await setDoc(doc(db, 'usuarios', uid), {
        nombre: name, correo: email, rol: 'reportante', fechaRegistro: serverTimestamp()
    });
    return { auth, db, uid, email, password };
}

async function check(label, run) {
    await run();
    console.log('OK ' + label);
}

const denied = { code: 'permission-denied' };
try {
    const owner = await account('reportante');
    const other = await account('otro');
    const staff = await account('responsable');
    const admin = await account('administrador');
    await test.withSecurityRulesDisabled(async context => {
        const db = context.firestore();
        await Promise.all([
            updateDoc(doc(db, 'usuarios', staff.uid), { rol: 'responsable' }),
            updateDoc(doc(db, 'usuarios', admin.uid), { rol: 'admin' }),
            setDoc(doc(db, 'categorias', 'iluminacion'), { nombre: 'Iluminación' }),
            setDoc(doc(db, 'edificios', 'edificio-a'), { nombre: 'Edificio A' })
        ]);
    });

    await check('01 Login válido y rol asociado al UID', async () => {
        await signOut(owner.auth);
        const result = await signInWithEmailAndPassword(owner.auth, owner.email, owner.password);
        assert.equal(result.user.uid, owner.uid);
        assert.equal((await getDocFromServer(doc(owner.db, 'usuarios', owner.uid))).data().rol, 'reportante');
    });

    await check('02 Credenciales incorrectas rechazadas', async () => {
        await signOut(other.auth);
        await assert.rejects(signInWithEmailAndPassword(other.auth, other.email, randomBytes(24).toString('hex')),
            error => ['auth/wrong-password', 'auth/invalid-credential', 'auth/invalid-login-credentials'].includes(error.code));
        await signInWithEmailAndPassword(other.auth, other.email, other.password);
    });

    const reportPath = 'incidencias/incidencia-prueba';
    const initialPath = reportPath + '/historial_estados/inicial';
    const nextPath = reportPath + '/historial_estados/seguimiento';
    const categoryPath = 'categorias/iluminacion';

    await check('03 Alta, folio e historial inicial del reportante', async () => {
        const batch = writeBatch(owner.db);
        batch.set(doc(owner.db, reportPath), {
            folio: 'RC-2026-0001', titulo: 'Luz apagada',
            descripcion: 'La luz del pasillo no enciende.',
            categoriaId: 'iluminacion', edificioId: 'edificio-a', aula: 'A1',
            prioridad: 'media', estado: 'reportado', reportanteId: owner.uid,
            fechaCreacion: serverTimestamp(), fechaActualizacion: serverTimestamp(),
            ultimoMovimientoId: 'inicial'
        });
        batch.set(doc(owner.db, initialPath), {
            estadoAnterior: null, estadoNuevo: 'reportado', responsableId: owner.uid,
            comentario: 'Alta del reporte', fecha: serverTimestamp()
        });
        batch.set(doc(owner.db, 'contadores/folios-2026'), {
            ultimoFolio: 1, ultimaIncidenciaId: 'incidencia-prueba'
        });
        await batch.commit();
        assert.equal((await getDocFromServer(doc(owner.db, reportPath))).data().folio, 'RC-2026-0001');
        assert.equal((await getDocFromServer(doc(owner.db, initialPath))).data().estadoNuevo, 'reportado');
    });

    function transition(account) {
        const batch = writeBatch(account.db);
        batch.update(doc(account.db, reportPath), {
            estado: 'en_proceso', responsableId: account.uid,
            fechaActualizacion: serverTimestamp(), ultimoMovimientoId: 'seguimiento'
        });
        batch.set(doc(account.db, nextPath), {
            estadoAnterior: 'reportado', estadoNuevo: 'en_proceso', responsableId: account.uid,
            comentario: 'Se inició la atención', fecha: serverTimestamp()
        });
        return batch.commit();
    }

    await check('04 El reportante no puede efectuar otra transición', async () => {
        await assert.rejects(transition(owner), denied);
    });
    await check('05 El responsable cambia estado e historial de forma atómica', async () => {
        await transition(staff);
        assert.equal((await getDocFromServer(doc(owner.db, reportPath))).data().estado, 'en_proceso');
        assert.equal((await getDocFromServer(doc(owner.db, nextPath))).data().responsableId, staff.uid);
    });
    await check('06 Reportante ajeno no puede leer ni editar la incidencia', async () => {
        await assert.rejects(getDocFromServer(doc(other.db, reportPath)), denied);
        await assert.rejects(updateDoc(doc(other.db, reportPath), {
            titulo: 'Otro título', fechaActualizacion: serverTimestamp()
        }), denied);
    });
    await check('07 Administrador edita otro perfil; ningún usuario cambia su propio rol', async () => {
        await assert.rejects(updateDoc(doc(owner.db, 'usuarios', owner.uid), { rol: 'admin' }), denied);
        await assert.rejects(updateDoc(doc(admin.db, 'usuarios', admin.uid), { rol: 'reportante' }), denied);
        await updateDoc(doc(admin.db, 'usuarios', other.uid), { rol: 'responsable' });
        assert.equal((await getDocFromServer(doc(other.db, 'usuarios', other.uid))).data().rol, 'responsable');
    });
    await check('08 Catálogos exigen sesión', async () => {
        assert.ok((await getDocFromServer(doc(owner.db, categoryPath))).exists());
        const visitor = test.unauthenticatedContext().firestore();
        await assert.rejects(getDocFromServer(doc(visitor, categoryPath)), denied);
    });
} finally {
    await Promise.all(apps.map(deleteApp));
    await test.cleanup();
}
