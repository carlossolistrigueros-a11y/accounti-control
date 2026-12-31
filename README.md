# ACCOUNTI Control (Android)

**ACCOUNTI Control** es un software de contabilidad **multiempresa para PYMES** diseñado para teléfonos **Android** (Vite + Capacitor 7 + PWA offline) basado en las **NIIF para las PYMES**.

---

## Características principales

- **Perfil del usuario y apariencia:** captura nombre, fecha de nacimiento (calendario), país de origen y color personalizable de la aplicación.
- **Contabilidades 100% separadas (Multiempresa):** crea múltiples negocios y cambia entre ellos en un toque desde la barra superior. Cada negocio mantiene su propio plan de cuentas, moneda genérica (`$` o `UM`), tasas de impuestos, libro diario, mayor y estados financieros completamente independientes.
- **Impuestos configurables por país y por negocio:** define el nombre y porcentaje del **Impuesto al Valor Agregado** (IVA, IGV, ITBMS, ISV, etc.) y del **Impuesto de Renta** (ISR, Impuesto sobre la Renta, IRAE, etc.).
- **Libro Diario con Modo Rápido y Partida Doble Manual:** registra operaciones PYME con cálculo automático del impuesto al valor agregado (débito y crédito fiscal) o crea asientos manuales multi-línea con validación estricta `Debe = Haber`.
- **Mayorización automática (Cuentas T) y Balance de Comprobación:** verifica al instante que todos los saldos cuadren.
- **Estados Financieros según NIIF para PYMES (exportables a PDF / CSV):**
  - **Estado de Situación Financiera** (Sección 4 — Activo/Pasivo Corriente y No Corriente, Patrimonio y verificación automática `Activo = Pasivo + Patrimonio`).
  - **Estado del Resultado Integral** (Sección 5 y 29 — con provisión automática del Impuesto de Renta configurado).
  - **Estado de Flujos de Efectivo** (Sección 7 — Método Directo clasificado en Actividades de Operación, Inversión y Financiación, conciliado automáticamente con Efectivo y Bancos).
  - **Estado de Cambios en el Patrimonio** (Sección 6) y **Resumen Fiscal del Periodo**.

---

## Cómo instalar el APK en tu teléfono Android

1. Abre la pestaña **Actions → Build Android APK** en este repositorio.
2. En la ejecución más reciente en verde, descarga el archivo **`ACCOUNTI-Control-debug-apk`** en la sección **Artifacts**.
3. Descomprime el `.zip` y abre `ACCOUNTI-Control-debug.apk` en tu teléfono Android para instalarlo.

### Compilación local con Android Studio

```bash
npm install
npm run cap:sync
npm run android:open
```
