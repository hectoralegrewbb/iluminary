import type { Thing } from "@/game/levelDoc";
import { CITY, GARDENER, GUARD, LOOKOUT, MOSSY, MUSICIAN, POSTMAN, SWEEPER, collector, count, d33, folk, note, operator, sit, sleep } from "@/game/cast/voices";

/** Quién aparece en los niveles que se sumaron para Steam. Las reglas de cada voz están en script.ts y voices.ts. */
export const SCRIPT_ADDED: Record<number, Thing[]> = {
  // el subte, en los niveles que se sumaron
  206: [
    folk(GUARD, 74, 17, "Sin boleto no se pasa. Con boleto tampoco: no hay tren.|Bueno, pasá. Pero no corras en la escalera."),
    note(154, 16, "PLANO DE LA RED. Usted está acá. (La flecha señala todo el mapa.)"),
  ],
  207: [
    note(92, 18, "PROHIBIDO VIAJAR EN EL TECHO. (Adentro no abren las puertas.)"),
    d33(206, 15, "Ocho vagones. Pasajeros: cero. Los conté por las ventanas.|Ella iba en el tercero. Este tren no tiene tercero."),
  ],
  208: [
    sleep(82, 37, "¿Está oscuro o cerré los ojos?|No me digas. Así cuento mejor."),
  ],
  209: [
    folk(SWEEPER, 192, 27, "Uno va y el otro vuelve. Llevan el mismo polvo.|Les hago señas. Un día va a frenar uno."),
  ],
  210: [
    note(96, 23, "SEÑAL 7: verde. SEÑAL 8: verde. SEÑAL 9: verde. (Nadie las volvió a poner en rojo.)"),
    count(204, 18, "Shh. Luces. Vienen de a dos.|Las de adelante no saben que las siguen."),
  ],
  // las cloacas
  211: [
    folk(GARDENER, 74, 22, "Nadie plantó nada acá. Cayó agua, cayó una semilla, y listo.|A veces no hace falta un plan."),
    sit(156, 21, "Diecinueve ranas. Se callan cuando las cuento.|Me hago el distraído."),
  ],
  212: [
    collector(84, 24, "Una se abre y la otra se cierra. Nunca las dos.|Me pasa algo parecido. No sé con quién."),
    note(160, 16, "PRIMERO la de la izquierda. DESPUÉS la otra. (Abajo, con otra letra: ¿la izquierda de quién?)"),
  ],
  213: [
    folk(MUSICIAN, 82, 16, "La madera suena a do. El agua, a peligro.|Con eso ya tenés una canción corta."),
  ],
  214: [
    note(12, 93, "MARCA DE CRECIDA: esta es la última, seguro. (Tachado.)"),
  ],
  // la avenida
  215: [
    folk(MUSICIAN, 46, 22, "A esta hora no se toca. La gente duerme.|Hace cuarenta años que son las tres de la tarde."),
    sit(134, 20, "Doce medias colgadas. Ningún par.|Son como yo: vinieron de a una."),
  ],
  216: [
    note(84, 19, "LIQUIDACIÓN POR CIERRE. Últimos días. (Debajo, cientos de rayitas.)"),
  ],
  217: [
    folk(LOOKOUT, 78, 17, "El día que se cortó la luz, todos miraron para arriba.|Fue la última noche con estrellas. Nadie pidió que la arreglaran."),
    d33(152, 30, "Vos hacés andar los semáforos. Yo los cuento.|Somos una buena municipalidad."),
  ],
  218: [
    folk(GUARD, 7, 20, "El diez. ¿Viste? Yo sabía que iba a acertar.|No frena. Pero pasa."),
    note(228, 20, "RAMAL 10. Próxima parada: consulte. (El chofer no contesta. No hay chofer.)"),
  ],
  219: [
    note(104, 22, "PEAJE. Tenga el cambio justo. (La barrera está levantada. Hay una moneda en el piso.)"),
    d33(268, 24, "Desde arriba parece una regla rota.|Medí con ella. Falta un pedazo así de grande."),
  ],
  220: [
    folk(POSTMAN, 98, 23, "Última cuadra. Después, edificios. En uno de esos estaba el cuarto B.|Si lo ves, decile que sigo en camino."),
    sit(400, 24, "¿Contaste cuántas veces casi te pisan? Yo sí.|No te lo digo. Te vas a asustar."),
  ],
  // los edificios: acá vivía alguien
  221: [
    note(76, 25, "PARA EL CARTERO: si no estoy, pasala por debajo de la puerta. Vuelvo el lunes. B."),
    note(160, 25, "(En la pared, marcas de lápiz.) 3 años. 4 años. 5 años y D33 no cuenta, porque es un volador."),
    sit(232, 24, "Acá no jugábamos. Acá era casa.|Uno, dos, tres piezas. La cuarta era la de ella."),
  ],
  222: [
    folk(SWEEPER, 68, 16, "Para que uno suba, otro tiene que bajar. Yo bajo.|Total, el polvo está abajo."),
  ],
  223: [
    note(88, 19, "OFICINA 14. Reclamos por falta de sol: complete el formulario 9. Formularios 9 agotados."),
    count(176, 17, "Shh. Ficheros. Están todos vacíos.|Alguien se llevó los nombres."),
  ],
  224: [
    note(50, 20, "EN CASO DE INCENDIO use la escalera. En caso de escalera, rece."),
  ],
  225: [
    collector(102, 17, "Todas las sogas van a un solo lugar.|Tiré de una. Me pareció que alguien tiraba del otro lado."),
    d33(160, 20, "¡Vos bajás y eso sube! ¡Vos bajás y eso sube!|Perdón. Es que nunca me había dado un número tan justo."),
  ],
  // la cima
  226: [
    folk(GARDENER, 84, 21, "Lavaron la ropa el último día. ¿Quién lava la ropa el último día?|Alguien que pensaba volver."),
  ],
  227: [
    note(190, 17, "AGUA POTABLE. Capacidad: 5000 litros. (Rayado: 4000. 3000. 12.)"),
  ],
  228: [
    sit(64, 18, "Tienen un trapito cada una. Limpiaban para que se viera el cielo.|Después quedó limpio el vidrio y no había qué ver."),
  ],
  229: [
    folk(LOOKOUT, 84, 25, "No son tormentas. Es la tapa, que descarga lo que le sobra.|Igual pido un deseo con cada uno."),
    note(290, 18, "PARARRAYOS FUERA DE SERVICIO. Mantenga la calma. Mantenga la distancia. Mantenga algo."),
  ],
  230: [
    count(192, 17, "Shh. Vueltas de la veleta. Va, viene.|Cada vez que viene me parece que trae a alguien."),
  ],
  // las naves
  231: [
    note(78, 24, "UNIFORMES. Talla única. (Son todos de tu talla.)"),
    d33(160, 19, "Hay noventa y nueve colgados y una percha sola.|No me gusta esa percha."),
  ],
  232: [
    folk(CITY, 82, 46, "LIMPIO. LIMPIO. LIMPIO.|NO PREGUNTE QUÉ SE LAVA."),
  ],
  233: [
    note(96, 44, "DEPÓSITO 3. Contenido: recuerdos varios. Frágil. No apilar."),
  ],
  234: [
    operator(98, 18, "Turno noche. Acá no hay noche. Igual se siente.|El del sombrero está sentado. Mira una tuerca."),
    sleep(166, 26, "Tres guardias. Nueve pasos cada uno. Me dormí en el veinti..."),
  ],
  235: [
    folk(CITY, 188, 40, "TODO SE APROVECHA.|USTED TAMBIÉN."),
  ],
  236: [
    note(21, 67, "CARGA MÁXIMA: 40 cápsulas. VACÍAS: no figura en el manual."),
  ],
  237: [
    note(92, 49, "CONTROL DE CALIDAD. Motivo de rechazo: despierta. Motivo de rechazo: despierta. Motivo de rechazo: pregunta por su mamá."),
    folk(CITY, 268, 33, "APROBADO. APROBADO. APROBADO.|HACE AÑOS QUE NO MIRO QUÉ APRUEBO."),
  ],
  // la ciudad en los cielos: a D33 ya se lo llevaron
  238: [
    folk(CITY, 84, 24, "HERMOSO DÍA.|TODOS LOS DÍAS SON ESTE DÍA."),
    note(168, 20, "PLAZA DE LOS AGRADECIDOS. Los bancos se limpian solos cada una hora."),
  ],
  239: [
    note(86, 34, "DEVUELTA AL REMITENTE: cuarto B. Destinatario: no se despierta."),
    operator(182, 24, "Llegó una carta de abajo. Sin nombre. Adentro hay una tuerca.|Está prohibido guardar cosas. La guardé."),
  ],
  240: [
    note(186, 36, "JARDÍN. No riegue. No toque. No huela: no se programó olor."),
  ],
  241: [
    folk(CITY, 90, 19, "MIRE. NO TOQUE.|YO MIRO DESDE QUE ME ENCENDIERON."),
  ],
  242: [
    note(92, 29, "LAS PUERTAS SE CIERRAN POR SU SEGURIDAD. La seguridad está del otro lado."),
  ],
  243: [
    operator(98, 15, "Cámara 11. Uno chiquito, con luz. No figura en ninguna lista.|Bajé el volumen de la alarma. Un poquito nomás."),
  ],
  244: [
    note(7, 29, "(Raspado en la chapa, a la altura de un nene.) POR ACÁ SE SALE."),
    note(120, 13, "MANTENIMIENTO. Se oyen números adentro de la pared. Revisar cañería."),
  ],
  // el bosque
  245: [
    folk(MOSSY, 86, 24, "Acá no pasa nada. Es lo mejor que tenemos.|Sentate. El bosque ya sabe que llegaste."),
    sit(178, 23, "Mariposas: siete. Ranas: dos. Árboles: no sé, se mueven.|Me equivoqué tres veces y no pasó nada."),
  ],
  246: [
    sit(140, 28, "Salté uno. Yo vuelo, no hace falta que salte.|Igual salté uno."),
  ],
  247: [
    folk(MOSSY, 92, 24, "Tres hermanos. Los apagaron juntos y se durmieron juntos.|Si despertás a uno, pregunta por los otros."),
    note(182, 20, "Pasé caminando y no se despertaron. Si leés esto, sacate los zapatos."),
  ],
};
