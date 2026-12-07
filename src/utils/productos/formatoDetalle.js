export const MAX_CARACTERES_DETALLE = 2000;

// Formato deliberadamente limitado: texto, negritas y listas. Nunca HTML.
export function separarNegritas(texto) {
  return texto.split(/(\*\*[^*\n]+\*\*)/g).filter(Boolean).map((parte) => (
    parte.startsWith("**") && parte.endsWith("**")
      ? { texto: parte.slice(2, -2), negrita: true }
      : { texto: parte, negrita: false }
  ));
}

export function interpretarDetalle(texto = "") {
  const bloques = [];
  for (const linea of texto.replace(/\r\n?/g, "\n").split("\n")) {
    if (!linea.trim()) {
      if (bloques.length) bloques.at(-1).cerrado = true;
      continue;
    }
    const item = linea.match(/^\s*(?:([-*•])\s+|(\d+)\.\s+)(.*)$/);
    const tipo = item ? (item[2] ? "ol" : "ul") : "p";
    const anterior = bloques.at(-1);
    // Un párrafo nuevo tras una línea vacía se detecta con la posición original.
    if (anterior && anterior.tipo === tipo && !anterior.cerrado) {
      anterior.lineas.push(item ? item[3] : linea);
    } else {
      bloques.push({ tipo, inicio: item?.[2] ? Number(item[2]) : 1,
        lineas: [item ? item[3] : linea], cerrado: false });
    }
  }
  return bloques;
}

export function aplicarFormatoDetalle(valor, inicio, fin, formato) {
  let desde = inicio;
  let hasta = fin;
  let reemplazo;
  let seleccionInicio;
  let seleccionFin;
  if (formato === "negrita") {
    const texto = valor.slice(inicio, fin) || "Texto";
    if (texto.startsWith("**") && texto.endsWith("**") && texto.length > 4) {
      reemplazo = texto.slice(2, -2);
      seleccionInicio = desde;
      seleccionFin = desde + reemplazo.length;
    } else if (valor.slice(inicio - 2, inicio) === "**" && valor.slice(fin, fin + 2) === "**") {
      desde -= 2;
      hasta += 2;
      reemplazo = texto;
      seleccionInicio = desde;
      seleccionFin = desde + texto.length;
    } else {
      reemplazo = `**${texto}**`;
      seleccionInicio = desde + 2;
      seleccionFin = seleccionInicio + texto.length;
    }
  } else {
    desde = inicio === 0 ? 0 : valor.lastIndexOf("\n", inicio - 1) + 1;
    const ultimoCaracter = fin > inicio && valor[fin - 1] === "\n" ? fin - 1 : fin;
    const salto = valor.indexOf("\n", ultimoCaracter);
    hasta = salto < 0 ? valor.length : salto;
    const lineas = valor.slice(desde, hasta).split("\n");
    const patron = formato === "numerada" ? /^\d+\.\s+/ : /^[-*•]\s+/;
    const quitar = lineas.every((linea) => patron.test(linea));
    reemplazo = lineas.map((linea, indice) => {
      const texto = linea.replace(/^(?:[-*•]|\d+\.)\s+/, "");
      return quitar ? texto : `${formato === "numerada" ? `${indice + 1}.` : "-"} ${texto}`;
    }).join("\n");
    seleccionInicio = desde;
    seleccionFin = desde + reemplazo.length;
  }
  return { valor: valor.slice(0, desde) + reemplazo + valor.slice(hasta),
    inicio: seleccionInicio, fin: seleccionFin };
}
