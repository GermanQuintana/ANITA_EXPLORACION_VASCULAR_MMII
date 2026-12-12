# CartoVena

Cartografía de eco-Doppler venoso de miembros inferiores para cirugía vascular. La aplicación incluye español e inglés, modo día y noche, dictado en el dispositivo y edición manual de 28 estructuras por lado.

**Prototipo para evaluación con casos ficticios.** La unidad debe validar el funcionamiento clínico, técnico y de protección de datos antes de usarlo con pacientes. La confirmación de revisión es una marca del profesional, sin firma electrónica.

## Inicio rápido

Abre [CartoVena en la web](https://germanquintana.github.io/ANITA_EXPLORACION_VASCULAR_MMII/CartoVena.html?v=1.2) o **CartoVena.app** en el Mac donde se haya compilado. Comprueba que ves **v1.2** al pie. La alternativa portátil es descargar **CartoVena.html** y abrir el archivo local en un navegador de escritorio. Los recursos están incluidos. Para explorar la interfaz, elige **Cargar ejemplo**.

1. Selecciona ES o EN antes de empezar. Pulsa **Iniciar dictado** o la barra espaciadora y autoriza el micrófono y el reconocimiento de voz. Usa frases breves separadas por pausas de unos dos segundos.
2. Indica el lado. El valor inicial es el derecho. **Bilateral** aplica el siguiente hallazgo a ambos lados hasta cambiar la selección. Los dos botones interiores del mapa permiten consultar cada dibujo durante el registro bilateral.
3. Dicta un vaso con el estado y las medidas, incluidas las unidades. Para la safena magna especifica muslo, rodilla o pierna. Para válvulas especifica la safena o presenta primero la unión correspondiente.
4. Si necesitas corregir el último cambio, di **deshacer**. Para revisar una estructura, toca el mapa, el protocolo o su fila del informe. Las frases que el intérprete marca como dudosas se pueden editar, descartar o conservar como nota.
5. Di **ver informe**. Comprueba los campos registrados, las medidas, la lateralidad y las notas. Di **confirmar revisión** en esa vista cuando corresponda y **generar PDF**. El PDF se marca como borrador mientras no conste la revisión. Los casos de demostración se identifican como ficticios.
6. Di **detener dictado** para liberar el micrófono. Durante una pausa el micrófono sigue activo para reconocer la orden de reanudar.

| Español | English |
| --- | --- |
| Derecha. Femoral común permeable, compresible y competente. | Right. Common femoral patent, compressible and competent. |
| Safena magna en muslo de seis coma cuatro milímetros. | Great saphenous vein in the thigh six point four millimeters. |
| Unión safenofemoral incompetente con reflujo de uno coma ocho segundos con Valsalva. | Saphenofemoral junction incompetent with reflux of one point eight seconds with Valsalva. |
| Izquierda. Poplítea sin trombosis. | Left. Popliteal without thrombosis. |
| Cambiar de lado / Siguiente vaso | Switch sides / Next vessel |
| Deshacer / Rehacer | Undo / Redo |
| Pausar dictado / Reanudar dictado | Pause dictation / Resume dictation |
| Descartar última frase / Última frase a notas | Dismiss last phrase / Move last phrase to notes |
| Ver informe / Confirmar revisión | View report / Confirm review |
| Generar PDF / Detener dictado | Generate PDF / Stop dictation |

También reconoce paciente, historia clínica, profesional, motivo, posición, observaciones y conclusión, seguidos de texto. En inglés usa patient, record, clinician, indication, position, notes e impression. El texto libre conserva el idioma original. En **Transcripción** puedes dictar con el teclado del sistema, escribir o pegar texto. Tras una pausa de 0,85 segundos se actualizan el mapa, el protocolo y el informe. **Aplicar** o Intro permiten adelantar ese paso. **Nuevo texto** inicia otro fragmento. Para eliminar un dato guardado, abre la estructura y edítala. Limpiar la transcripción conserva los hallazgos.

## Anotaciones en el mapa

Cada segmento se representa en azul si consta como competente, en rojo si consta como incompetente y en gris suave si falta la valoración. El diámetro (Ø, en mm) y el tiempo de reflujo (s) aparecen junto al nombre de la estructura. Una trombosis expresamente registrada se representa en morado y tiene prioridad en el mapa. Las medidas aisladas, la sospecha y la ausencia de trombosis mantienen el gris si no se ha registrado competencia. Los dibujos manuales se mantienen independientes. En la tabla del PDF se conserva el texto completo.

Al dictar una válvula o una tributaria del cayado se abre el detalle de las uniones. Di «ver mapa» o «ver uniones» para cambiar de vista. En inglés usa «show map» y «show junctions».

## Archivos y privacidad

- El menú de tres puntos permite guardar y abrir **estudios editables** con extensión `.cartovena`. Incluyen datos del estudio, hallazgos, dibujos y fragmentos pendientes. Se cifran con AES-GCM de 256 bits y una clave derivada con PBKDF2-SHA256, 600 000 iteraciones y sal aleatoria. Conserva la contraseña de al menos 12 caracteres en un lugar seguro. No hay recuperación.
- En Mac los archivos se guardan en Descargas. **Compartir PDF** abre el selector del sistema. En navegadores sin esa función se descarga el archivo. El PDF, el PNG y el portapapeles contienen información sin cifrar. Usa los canales aprobados por el centro. Reabrir un estudio exige volver a revisar los datos.
- La sesión reside en memoria. Al cerrarla se pierden los cambios sin exportar. No hay cookies, almacenamiento web persistente, analítica, grabación de audio ni servidor clínico de la aplicación.
- El Mac comprueba el soporte de reconocimiento local y lo exige al servicio de voz del sistema. La versión web necesita un navegador que admita reconocimiento local y tenga el idioma disponible. En ambos casos se puede escribir o pegar texto. La descarga de idiomas puede requerir conexión. Consulta la documentación de [Apple](https://developer.apple.com/documentation/speech/sfspeechrecognitionrequest/requiresondevicerecognition) y [MDN](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/processLocally).
- Aviso legal, privacidad y cookies se encuentran al pie. Antes del despliegue, completar en `src/dialogs.js` la identidad y los datos del prestador y del responsable, el contacto del delegado de protección de datos, la base jurídica, la condición aplicable a datos de salud, la conservación, los destinatarios y el ejercicio de derechos. Revisar la infraestructura y los requisitos regulatorios con la entidad. Referencias [RGPD](https://eur-lex.europa.eu/eli/reg/2016/679/oj/spa), [LSSI](https://boe.es/buscar/act.php?id=BOE-A-2002-13758) y [AEPD](https://www.aepd.es/guias/guia-cookies.pdf).

## Prueba rápida de dictado

Prueba con «Femoral común derecha competente. Safena magna en el muslo incompetente de seis milímetros. Poplítea con trombosis». La femoral común quedará azul, la safena magna del muslo roja con Ø 6 mm y la poplítea morada. Los segmentos restantes seguirán grises. Desde la lista bajo la transcripción puedes corregir los últimos vasos. En el informe puedes comprobar todos los datos.

Si falta el segmento de la safena magna, responde «muslo», «rodilla» o «pierna» como siguiente frase. Los fragmentos dudosos se muestran en el informe para corregirlos, pasarlos a observaciones o descartarlos. El PDF contiene los hallazgos estructurados y las notas, sin transcribir literalmente el historial de voz.

Si el navegador no ofrece reconocimiento local, usa el dictado del teclado en **Transcripción**. Revisa antes los ajustes de privacidad del servicio de dictado del sistema.

## Alcance clínico

El mapa es esquemático. Las variantes de trayecto requieren revisión. Los datos se extraen mediante reglas y pueden existir errores de reconocimiento, asignación o interpretación. La aplicación diferencia competencia, permeabilidad, compresibilidad, trombosis, flujo retrógrado y anatomía. Las medidas solas no clasifican automáticamente el vaso. Los avisos de tiempo orientan la revisión en los segmentos definidos. Los vasos sin información permanecen sin valorar. La tabla incluye todas las estructuras del lado con datos o de ambos si hay registro bilateral. Para varios hallazgos en una misma estructura, detalla los distintos puntos y medidas en las observaciones y el mapa.

Las referencias para revisar las denominaciones y los criterios han sido las [guías SVS, AVF y AVLS](https://pmc.ncbi.nlm.nih.gov/articles/PMC11523430/), el [consenso sobre safena anterior](https://pubmed.ncbi.nlm.nih.gov/38008181/) y la [revisión ecográfica del sistema superficial](https://pmc.ncbi.nlm.nih.gov/articles/PMC8175108/).

## Construcción y pruebas

Con Node.js y npm, ejecuta desde la raíz del proyecto los comandos siguientes.

```sh
npm ci
npm test
npm run build
```

El HTML autónomo se reconstruye desde `src/`. Para generar la aplicación en macOS, usa las herramientas de línea de comandos de Xcode y ejecuta los comandos siguientes. La firma de desarrollo local se aplica a la arquitectura del equipo. No está notarizada para distribución.

```sh
npm run mac
CartoVena.app/Contents/MacOS/CartoVena --self-test
open CartoVena.app
```

Para probar el flujo de aplicación con Chrome instalado, ejecuta `npm run qa`. Para revisar la geometría y contenido con Python y pdfplumber, ejecuta `python3 test/layout.py` a continuación. Las pruebas usan datos ficticios y eventos de voz simulados. La prueba nativa verifica la aplicación de texto, la conexión entre Swift y el mapa, el informe, el cifrado y el PDF sin activar el micrófono.

En macOS, la prueba opcional `node test/speech.cjs` usa audio sintético de la voz Paulina y el motor de reconocimiento local de Chrome en un perfil de prueba aislado. Puede descargar el paquete de voz. Comprueba la transcripción en español, los colores, el informe y la descarga de un PDF. La precisión del reconocimiento depende de las voces y versiones instaladas.

En la unidad conviene probar con cada equipo, idioma y micrófono, incluyendo ruido de fondo, negaciones, lados, pausas, cifras decimales y correcciones. Mantén fuera del repositorio los datos de pacientes, los borradores, los informes reales y las grabaciones. Los PDF incluidos en `examples/` son demostraciones ficticias.
