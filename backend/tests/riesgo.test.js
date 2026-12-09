// Casos T-01 a T-12 de docs/reglas_de_riesgo.md, sección 12 (RNF-08).
// Cada test.todo se cambia por test(...) cuando exista rules/riesgo.js.
import { test } from 'node:test';

test.todo('T-01 caso del reto con código: rojo, intervenir, inmediata, S-03, puntaje 100');
test.todo('T-02 seguridad por código crítico en frenos: S-01 y F-03');
test.todo('T-03 seguridad por reporte "El pedal se va al fondo": S-02 y F-03');
test.todo('T-04 unidad sana: verde, mantener, confianza alta');
test.todo('T-05 piso por servicio vencido: amarillo por F-01');
test.todo('T-06 piso por vencido y confianza baja: F-01 y F-02');
test.todo('T-07 rojo por suma de señales: puntaje 72, urgencia alta');
test.todo('T-08 amarillo normal: puntaje 50');
test.todo('T-09 caso literal del reto sin código: S-03, confianza baja');
test.todo('T-10 unidad sin datos: amarillo por F-02');
test.todo('T-11 validación: km negativo o intervalo 0 lanzan error');
test.todo('T-12 códigos sin lectura: amarillo por F-02');
test.todo('Botones: frenos + vibración + falla en tablero activa S-03 (reglas 5.5)');
