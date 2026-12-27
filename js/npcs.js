/* ==========================================================================
   Hospital 12 de Octubre — 3D NPCs & Interactive Baby Dialogues
   Enfermeras, médicos, celadores, pacientes y personal de seguridad.
   ========================================================================== */

const NPCS = [
  {
    id: 'npc_carmen',
    roomId: 'vestibulo',
    name: 'Enfermera Carmen',
    role: 'Enfermería · Admisión',
    x: 495, y: 715, angle: Math.PI * 0.75,
    outfit: '#26a69a', pants: '#e8f1f4', coat: false, hair: '#4a3123', skin: '#e8c2a5', accent: '#ffffff', hat: 'nurse',
    greeting: '¡Ay, madre mía! ¿Un recién nacido andando por el Vestíbulo del 12 de Octubre? ¡Y con la pulsera de maternidad puesta!',
    options: [
      { label: '«¡Aguu, ta-ta!» (Saludar)', reply: '¡Pero qué cosa más salada! Mira, ha habido un apagón de protocolo. Tienes que ir a Urgencias (al norte) para que te den la Tarjeta Verde y la primera cifra.' },
      { label: 'Enseñar la pulsera del 12O', reply: 'Sí, pone Maternidad · Módulo E. ¡Qué aventurero! Acuérdate de hablar con los médicos, pacientes y celadores: todos conocen trucos para abrir las puertas.' },
      { label: 'Señalar hacia la calle', reply: 'La salida a Avda. de Córdoba y Metro Línea 3 está en el Edificio Azul (al sur). Reúne las 4 cifras (I–IV) y la Tarjeta Azul. ¡Suerte, campeón!' }
    ],
    clueTitle: 'Enfermera Carmen (Admisión)',
    clueText: 'Habla con el personal y pacientes. Empieza en Urgencias (norte) para lograr la Tarjeta Verde y la cifra I.'
  },
  {
    id: 'npc_morales',
    roomId: 'urgencias',
    name: 'Dra. Morales',
    role: 'Médica · Urgencias',
    x: 478, y: 295, angle: 0.4,
    outfit: '#2e5c8a', pants: '#234a70', coat: true, hair: '#2e1d15', skin: '#dfad8c', accent: '#d94d4d',
    greeting: '¡Ostras! ¡Un bebé de guardia! Menos mal que el pequeño camina mejor que yo después de 24 horas en Urgencias.',
    afterPuzzleId: 'poi_triaje',
    afterGreeting: '¡Bravo, pequeñín! Has clavado el Triaje Manchester mejor que un residente de primer año. ¡Ya puedes cruzar al Pasillo Central con tu Tarjeta Verde!',
    options: [
      { label: '«¡Gugú!» (Mirar el monitor)', reply: 'Si quieres la Tarjeta Verde, ayúdame con el Monitor de Triaje Manchester. Ordena siempre por gravedad: Rojo → Naranja → Amarillo → Verde.' },
      { label: 'Estirar los bracitos', reply: '¡Ayyy, ven aquí pequeñín! En este hospital siempre decimos que un bebé sonriendo cura más que diez recetas. ¡A por esa tarjeta!' },
      { label: 'Hacer pucheros de sueño', reply: 'Tranquilo, cuando llegues al Jardín Terapéutico pregunta por Juan el celador; siempre tiene un biberón templadito guardado.' }
    ],
    clueTitle: 'Dra. Morales (Urgencias)',
    clueText: 'Orden Manchester: Rojo (inmediato) → Naranja → Amarillo → Verde.'
  },
  {
    id: 'npc_pilar',
    roomId: 'pasillo',
    name: 'Doña Pilar',
    role: 'Paciente · Vecina de Usera',
    x: 1205, y: 525, angle: Math.PI * 0.65,
    outfit: '#b8705e', pants: '#4d3e3a', coat: false, hair: '#d8dbe0', skin: '#e8c4ac', accent: '#f2e4c9',
    greeting: '¡Jesús bendito, qué muñeco más lindo! ¡Si eres más chico que mi bolso! ¿Qué haces dando un paseíto por el Pasillo Central, cielín?',
    options: [
      { label: 'Sonreír sin dientes', reply: '¡Me lo como! Escúchame, yo conozco este hospital desde que abrió en 1973. En Radiodiagnóstico (Módulo B) escondieron un número que solo se ve subiendo el contraste y la luz UV.' },
      { label: 'Dar pasitos rápidos', reply: '¡Uy, qué piernas tiene! Cuidado en Farmacia (Módulo C), que la farmacéutica es muy exigente con los mililitros exactos de la receta.' },
      { label: '«¡Baa, baa!» (Escuchar historias)', reply: 'Cuando nazca mi próximo nieto, le voy a pedir que nazca en el nuevo edificio del 12O igual de despierto que tú, vida mía.' }
    ],
    clueTitle: 'Doña Pilar (Pasillo Central)',
    clueText: 'En Radiodiagnóstico (Mód. B) hay que subir Contraste y Luz UV. En Farmacia (Mód. C), respeta las dosis exactas.'
  },
  {
    id: 'npc_alvaro',
    roomId: 'radiologia',
    name: 'Técnico Álvaro',
    role: 'Técnico · Radiodiagnóstico',
    x: 955, y: 235, angle: -0.9,
    outfit: '#4c738f', pants: '#2f4b5e', coat: false, hair: '#252525', skin: '#d8aa86', accent: '#58f7c8',
    greeting: '¡Eh, pequeñajo! Cuidado que la máquina de Resonancia RM/TAC de al lado hace un ruido tremendo. No te acerques con nada metálico... ¡ni el imperdible del pañal!',
    afterPuzzleId: 'poi_radiologia',
    afterGreeting: '¡Qué ojo de lince tienes! Ya revelaste la cifra II bajo luz UV. Ahora pásate por Farmacia (Módulo C) para conseguir la Tarjeta Blanca.',
    options: [
      { label: 'Señalar el Negatoscopio', reply: '¡Listo el chaval! Alguien marcó la segunda cifra (II) con tinta radiopaca en la placa. Mueve ambos reguladores (Contraste y Luz UV) hacia la derecha y brillará como un semáforo.' },
      { label: 'Taparse las orejitas', reply: 'Tranquilo, ahora mismo está en reposo. Puedes revisar la radiografía sin sustos.' },
      { label: '«¡Taaa!» (Aplaudir)', reply: '¡Así me gusta! Cuando tengas la cifra II, pásate por Farmacia (Módulo C) para conseguir la Tarjeta Blanca.' }
    ],
    clueTitle: 'Técnico Álvaro (Mód. B)',
    clueText: 'En el negatoscopio, sube tanto Contraste como Luz UV por encima del 70% para revelar la cifra II.'
  },
  {
    id: 'npc_sofia',
    roomId: 'farmacia',
    name: 'Farmacéutica Sofía',
    role: 'Farmacia Hospitalaria',
    x: 1412, y: 235, angle: 0.7,
    outfit: '#edf2f4', pants: '#2f6f68', coat: true, hair: '#1d1c24', skin: '#e8c2a5', accent: '#22a885',
    greeting: '¡Anda, pero si es el visitante más joven de la semana! ¿Buscas la Tarjeta Blanca para pasar a Quirófanos y Materno-Infantil?',
    afterPuzzleId: 'poi_farmacia',
    afterGreeting: '¡Fórmula clavada al mililitro! Ya tienes la Tarjeta Blanca para entrar al Módulo D (Quirófanos y UCI) y al Módulo E (Materno-Infantil).',
    options: [
      { label: 'Asentir con la cabecita', reply: 'Está dentro de la Vitrina de Dosificación. Mira bien la receta: B-12 es la mitad de 8 (4 ml), K-4 son 3 ml, y O-2 es el doble de K-4 (6 ml). ¡Tú puedes!' },
      { label: 'Intentar alcanzar el mostrador', reply: '¡Jaja, todavía te faltan unos cuantos biberones para llegar aquí arriba! Usa el botón de la vitrina aquí al lado.' },
      { label: '«¡Aguu!» (Dar las gracias)', reply: '¡De nada, peque! Con la Tarjeta Blanca se abren las puertas del Módulo D (Quirófanos) y del Módulo E (Materno-Infantil).' }
    ],
    clueTitle: 'Farmacéutica Sofía (Mód. C)',
    clueText: 'Dosis de la vitrina: B-12 = 4 ml, O-2 = 6 ml y K-4 = 3 ml.'
  },
  {
    id: 'npc_ortega',
    roomId: 'quirofano',
    name: 'Dr. Ortega',
    role: 'Cirujano · Quirófanos y UCI',
    x: 1875, y: 315, angle: -2.2,
    outfit: '#1c856d', pants: '#176b58', coat: false, hair: '#3b322c', skin: '#e3b896', accent: '#98f5db', hat: 'scrub',
    greeting: '¡Increíble! En treinta años operando en el 12 de Octubre nunca había visto entrar a un residente tan bajito... ¡y sin gorro quirúrgico!',
    afterPuzzleId: 'poi_quirofano',
    afterGreeting: '¡Pulso de campeón y monitor sincronizado! Con tu cifra III guardada, baja a ver a Auxiliar Marta en Materno-Infantil (Módulo E).',
    options: [
      { label: 'Mirar las luces del quirófano', reply: '¿Te gustan las lámparas? El monitor ECG de al lado tiene la cifra III. Pon la Frecuencia cerca de 3.0 y la Amplitud sobre 72 para estabilizar la onda verde.' },
      { label: '«¡Prfft!» (Hacer pompitas)', reply: '¡Menuda técnica respiratoria! Cuando termines aquí, recuerda visitar a Marta en Materno-Infantil (Módulo E).' },
      { label: 'Saludito militar de bebé', reply: '¡A sus órdenes, futuro jefe de cirugía! Mucho ánimo con tu fuga nocturna.' }
    ],
    clueTitle: 'Dr. Ortega (Mód. D)',
    clueText: 'Para sincronizar el ECG: Frecuencia ≈ 3.0 y Amplitud ≈ 72.'
  },
  {
    id: 'npc_juan',
    roomId: 'jardin',
    name: 'Celador Juan',
    role: 'Celador · Jardín Terapéutico',
    x: 865, y: 755, angle: 0.3,
    outfit: '#2f65a3', pants: '#234a78', coat: false, hair: '#524034', skin: '#d8ab8a', accent: '#f0b44b',
    greeting: '¡Hombre, el explorador del patio! Qué bien sienta respirar un poco aquí en el Jardín Terapéutico del 12 de Octubre, ¿eh?',
    options: [
      { label: 'Pedir energía para andar', reply: '¡Toma, un sorbito de biberón templado que guardaba la enfermera de guardia! Vas a notar las piernas como un cohete (+18% velocidad).', effect: 'boost' },
      { label: 'Mirar la fuente', reply: 'El agua relaja un montón. Si te pierdes en el edificio, pulsa el botón del plano para ver todos los módulos por colores.' },
      { label: '«¡Jajaja!» (Reírse)', reply: '¡Qué risa más contagiosa! Recuerda: la Pasarela de Vidrio de 15 metros te lleva directa al edificio mostaza (CAA).' }
    ],
    clueTitle: 'Celador Juan (Jardín)',
    clueText: 'Juan te dio un biberón templado (+18% velocidad). La Pasarela de Vidrio conecta con el CAA Mostaza.'
  },
  {
    id: 'npc_marta',
    roomId: 'materno',
    name: 'Auxiliar Marta',
    role: 'Pediatría · Módulo E',
    x: 1915, y: 715, angle: 1.5,
    outfit: '#e07a6c', pants: '#2c4c69', coat: false, hair: '#5c341f', skin: '#e8c4aa', accent: '#ffe194',
    greeting: '¡PILLADO! ¡Pero si eres el bebé de la cuna 4! ¿Te has escapado para ir a ver Madrid nada más nacer? ¡Qué valor tienes!',
    afterPuzzleId: 'poi_materno',
    afterGreeting: '¡Qué memoria tienes! Con la Tarjeta Mostaza ya puedes cruzar la Pasarela de Vidrio hacia el Edificio Mostaza (CAA). ¡Salúdame a tu familia!',
    options: [
      { label: 'Poner ojitos tiernos', reply: 'Ohhh, con esa carita no puedo regañarte... ¡Te ayudaré! Para sacar la Tarjeta Mostaza del Panel Sensorial, repite: Estrella (Verde) → Nube (Azul) → Sol (Mostaza) → Corazón (Rojo).' },
      { label: 'Señalar las cunas', reply: 'Tus compañeros de maternidad están todos dormiditos. ¡En cuanto cruces la Pasarela de Vidrio llegarás al Edificio Mostaza!' },
      { label: '«¡Mamá, dadá!»', reply: '¡Tu familia te espera justo en la plaza de salida, junto al Metro 12 de Octubre! Date prisa y no te resfríes.' }
    ],
    clueTitle: 'Auxiliar Marta (Mód. E)',
    clueText: 'Secuencia del Panel Sensorial: Estrella → Nube → Sol → Corazón.'
  },
  {
    id: 'npc_carlos',
    roomId: 'caa',
    name: 'Paciente Carlos',
    role: 'Paciente · Edificio Mostaza',
    x: 1380, y: 1035, angle: -0.6,
    outfit: '#d49a2a', pants: '#34414f', coat: false, hair: '#2a221d', skin: '#ddb08e', accent: '#ffffff',
    greeting: '¡Perdona, chavalín! Estoy esperando mi cita de ambulatorio y creía que me estaba dando sueño... ¡pero de verdad eres un bebé caminando por el CAA!',
    afterPuzzleId: 'poi_caa',
    afterGreeting: '¡Ole ahí! Ya volvieron las luces verdes del cuadro y tienes la Tarjeta Azul y la cifra IV. ¡Tira recto por la Galería Sur hacia la salida!',
    options: [
      { label: 'Tocar el cuadro eléctrico', reply: '¡Ojo con los deditos! Ya vi cómo funciona el Cuadro Eléctrico: si desde todo apagado pulsas solo C2 y C5, se encienden las 5 luces verdes.' },
      { label: '«¡Brrrrm!» (Jugar)', reply: 'Qué energía tienes, niño. Cuando consigas la Tarjeta Azul y la cifra IV, tira todo recto al oeste por la Galería Sur.' },
      { label: 'Señalar la pasarela', reply: 'Estas pasarelas acristaladas de 15 metros son una pasada, conectan el nuevo hospital con el Centro de Actividades Ambulatorias.' }
    ],
    clueTitle: 'Paciente Carlos (CAA)',
    clueText: 'En el cuadro eléctrico (todo apagado), pulsa C2 y C5 para encender los 5 circuitos.'
  },
  {
    id: 'npc_paco',
    roomId: 'azul',
    name: 'Vigilante Paco',
    role: 'Seguridad · Edificio Azul',
    x: 515, y: 1045, angle: Math.PI,
    outfit: '#1e3554', pants: '#13243b', coat: false, hair: '#4a4a4e', skin: '#e0b698', accent: '#f0b44b', hat: 'guard',
    greeting: '¡Alto ahí, pequeñín! ... ¡Je, je, es broma! Qué maravilla que hayas llegado hasta el Edificio Azul, justo al lado de Metro 12 de Octubre.',
    options: [
      { label: 'Enseñar las 4 cifras', reply: '¡Todo en orden! Introduce tu código de 4 dígitos (I · II · III · IV) en la Terminal de Salida y te abro las puertas correderas a la Avenida de Córdoba.' },
      { label: 'Dar un mini abrazo a su pierna', reply: '¡Ay, majísimo! Ahora mismo sales a ver el sol de Madrid. ¡Buena vida, chiquitín!' },
      { label: '«¡Adiós, adiós!» (Agitar mano)', reply: '¡Adiós, campeón! No olvides saludar cuando vuelvas ya mayorcito.' }
    ],
    clueTitle: 'Vigilante Paco (Ed. Azul)',
    clueText: 'Introduce el código completo (I–IV) en la Terminal de Salida para abrir el acceso a Metro L3.'
  }
];

window.HOSPITAL_NPCS = NPCS;
