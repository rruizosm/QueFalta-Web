// «Qué mirar al comprar…» de cada página de /precios/<producto>/.
// Consejos fijos (no dependen de los precios de la semana): solo hechos de la
// etiqueta, la norma o la conservación, sin cifras de mercado que caduquen.
// Las normas citadas: leche y mantequilla, Reglamento (UE) 1308/2013; huevos,
// Reglamento (CE) 589/2008; pan integral, Real Decreto 308/2019; jamón cocido,
// Real Decreto 474/2014; zumos y néctares, Real Decreto 781/2013.

export const PRECIOS_GUIA = {
  'leche-entera': [
    'Por norma, la leche entera tiene al menos un 3,5 % de grasa; la semidesnatada, entre un 1,5 % y un 1,8 %, y la desnatada, como mucho un 0,5 %.',
    'La UHT en brik aguanta meses sin abrir. La fresca pasteurizada dura pocos días en la nevera y suele costar más por litro.',
    'Una vez abierto, cualquier brik va a la nevera y conviene gastarlo en pocos días.',
  ],
  'leche-semidesnatada': [
    'Por norma, la semidesnatada tiene entre un 1,5 % y un 1,8 % de grasa.',
    'Las versiones enriquecidas (con calcio, vitaminas u omega-3) cuestan más y no entran en esta comparación.',
    'Una vez abierto, el brik va a la nevera y conviene gastarlo en pocos días.',
  ],
  'leche-sin-lactosa': [
    'La leche sin lactosa lleva lactasa, una enzima que descompone la lactosa. Por eso sabe algo más dulce.',
    'Tiene la misma proteína y el mismo calcio que la leche normal del mismo tipo.',
    'Comparamos entera, semidesnatada y desnatada juntas: mira el tipo en el nombre antes de decidir.',
  ],
  huevos: [
    'El primer número del código de la cáscara es el sistema de cría: 0 ecológico, 1 campero, 2 en suelo y 3 en jaula.',
    'La talla depende del peso de cada huevo: S (menos de 53 g), M (de 53 a 63 g), L (de 63 a 73 g) y XL (73 g o más). Compara tallas parecidas.',
    'La fecha de consumo preferente no puede pasar de 28 días desde la puesta. En casa, guárdalos en la nevera y sin lavar.',
  ],
  'yogur-natural': [
    'Los yogures se venden en packs de envases de 125 g: compara por kilo, no por pack.',
    'El natural no lleva azúcar añadido. El «natural azucarado» y los de sabores son otros productos.',
    'El yogur griego tiene más grasa y una textura más densa: no es comparable y lo dejamos fuera.',
  ],
  mantequilla: [
    'Por norma, la mantequilla tiene al menos un 80 % de materia grasa de la leche.',
    'Los productos para untar «ligeros» o con aceites vegetales no son mantequilla y no entran en la comparación.',
    'Con sal o sin sal cuesta parecido: elige según el uso. Se puede congelar.',
  ],
  'queso-rallado': [
    'Mira qué quesos lleva: muchas bolsas mezclan varios tipos (emmental, gouda, mozzarella…).',
    'Algunos llevan un antiapelmazante, como fécula o celulosa, para que no se pegue: está en los ingredientes.',
    'Una vez abierta, guarda la bolsa bien cerrada en la nevera y gástala en pocos días.',
  ],
  'aceite-de-oliva-virgen-extra': [
    'El virgen extra es la categoría más alta: aceite obtenido solo por procedimientos mecánicos y sin defectos en la cata.',
    'El «aceite de oliva» a secas es una mezcla de refinado y virgen, de otra categoría y más barata: no la comparamos aquí.',
    'Guárdalo lejos de la luz y del calor, que lo oxidan y le quitan aroma.',
  ],
  'aceite-de-girasol': [
    'El girasol «alto oleico» aguanta mejor las temperaturas altas y suele costar algo más.',
    'Para freír, no lo reutilices muchas veces: se degrada con cada uso.',
    'Se vende en botellas de 1 litro y garrafas de 5: compara siempre por litro.',
  ],
  'arroz-redondo': [
    'El arroz redondo absorbe más el sabor y es el de paellas y arroces caldosos. El largo queda más suelto.',
    'Las variedades con denominación de origen o el arroz bomba cuestan más: aquí comparamos el redondo normal.',
    'Guárdalo en un recipiente cerrado, en un sitio fresco y seco.',
  ],
  macarrones: [
    'La pasta seca de calidad es de sémola de trigo duro: lo pone en los ingredientes.',
    'La pasta integral, sin gluten o de legumbres es otro producto: compárala aparte.',
    'Seca y bien cerrada, se conserva muchos meses.',
  ],
  espaguetis: [
    'La pasta seca de calidad es de sémola de trigo duro: lo pone en los ingredientes.',
    'Los espaguetis integrales, sin gluten o de legumbres son otro producto: compáralos aparte.',
    'Seca y bien cerrada, se conserva muchos meses.',
  ],
  'tomate-frito': [
    'Mira el porcentaje de tomate en los ingredientes: cuanto más alto, más tomate y menos espesantes.',
    'Hay versiones con aceite de oliva, sin azúcar añadido o «estilo casero»: compáralas aparte si buscas una en concreto.',
    'Una vez abierto, guárdalo en la nevera en un recipiente cerrado y gástalo en pocos días.',
  ],
  'atun-en-aceite': [
    'Mira el peso escurrido: es el atún que te llevas, sin el aceite.',
    '«Atún claro», «atún» y «bonito del norte» son especies distintas y con precios distintos.',
    'El tipo de aceite (oliva o girasol) también cambia el precio: lo pone en la lata.',
  ],
  'galletas-maria': [
    'Mira en los ingredientes el tipo de grasa (girasol, palma…) y el azúcar por 100 g.',
    'Las versiones integrales, sin azúcar o sin gluten cuestan más y son otro producto.',
    'Con el paquete abierto, ciérralo bien para que no se ablanden.',
  ],
  'cafe-molido': [
    'El café «natural» es solo café tostado. El «mezcla» lleva una parte de torrefacto, tostado con azúcar, de sabor más fuerte.',
    'El arábica suele ser más suave y aromático; el robusta, más intenso y con más cafeína.',
    'Una vez abierto, guárdalo en un recipiente hermético: el molido pierde aroma rápido.',
  ],
  'cacao-soluble': [
    'Mira el orden de los ingredientes: en muchos solubles el primero es el azúcar, no el cacao.',
    'Hay versiones sin azúcar añadido: compáralas aparte si es lo que buscas.',
    'Guárdalo bien cerrado y en un sitio seco para que no se apelmace.',
  ],
  azucar: [
    'El azúcar blanco es sacarosa refinada. El moreno conserva parte de la melaza y suele costar más.',
    'El azúcar glas y el de caña integral son otros productos.',
    'En un sitio seco, se conserva prácticamente sin límite.',
  ],
  'harina-de-trigo': [
    'La harina de trigo de todo uso sirve para casi todo. La de fuerza, con más proteína, es para panes y masas que suben.',
    'La harina con levadura incorporada, para bizcochos, es otro producto: mira la etiqueta.',
    'Guárdala cerrada, en un sitio fresco y seco.',
  ],
  'garbanzos-cocidos': [
    'Mira el peso escurrido: el bote incluye el líquido de cocción.',
    'Enjuágalos antes de usarlos para quitarles parte de la sal del líquido.',
    'Los garbanzos secos salen más baratos por ración, pero necesitan remojo y cocción.',
  ],
  lentejas: [
    'Las más comunes son la pardina (pequeña y oscura), la castellana o rubia (más grande) y la verdina.',
    'La pardina no necesita remojo: con lavarla basta.',
    'Las lentejas cocidas en bote ahorran tiempo, pero cuestan más por ración.',
  ],
  'pan-de-molde': [
    'Desde 2019, el pan que se llama «integral» a secas tiene que ser 100 % de harina integral. Si no, debe decir qué porcentaje lleva.',
    'Con o sin corteza, y el tamaño de la rebanada, cambian el precio por kilo.',
    'Si no lo vas a gastar pronto, se congela bien.',
  ],
  'jamon-cocido': [
    'Por norma, «jamón cocido» es la pata trasera del cerdo. El «fiambre de jamón» lleva menos carne y más féculas, y cuesta menos.',
    'Mira el porcentaje de carne en la etiqueta: es lo que más diferencia unos de otros.',
    'Una vez abierto el paquete, gástalo en pocos días.',
  ],
  'pechuga-de-pollo': [
    'Entera, fileteada o en tacos: el corte cambia el precio por kilo.',
    'El pollo campero o de corral es otra categoría, más cara.',
    'Congela lo que no vayas a usar en uno o dos días.',
  ],
  platanos: [
    'El plátano de Canarias tiene Indicación Geográfica Protegida. La banana viene sobre todo de América y suele ser más barata.',
    'Se vende a granel o en bolsa: compara siempre por kilo.',
    'Si los quieres para varios días, cógelos algo verdes y guárdalos fuera de la nevera.',
  ],
  patatas: [
    'Hay patatas para freír, para cocer y para todo uso: mira la etiqueta de la malla.',
    'Se venden a granel y en mallas de varios kilos: compara siempre por kilo.',
    'Guárdalas en un sitio oscuro, fresco y ventilado, lejos de las cebollas.',
  ],
  'agua-mineral': [
    'El «agua mineral natural» y el «agua de manantial» son categorías distintas; las dos son aptas para beber.',
    'Si buscas un agua suave, mira el residuo seco en la etiqueta: cuanto más bajo, menos mineralizada.',
    'Se vende en botellas de medio litro a litro y medio y en garrafas: compara siempre por litro.',
  ],
  'coca-cola': [
    'Comparamos la Coca-Cola original. Zero, Light y sin cafeína son otras referencias.',
    'Se vende en latas, botellas de varios tamaños y packs: compara siempre por litro.',
    'Las colas de marca propia son mucho más baratas: las tienes en la página de refresco de cola.',
  ],
  'refresco-de-cola': [
    'Comparamos las colas de marca propia de cada cadena. Las versiones sin azúcar o sin cafeína son otras referencias.',
    'Se vende en latas, botellas y packs: compara siempre por litro.',
    'Para compararlas con la marca líder, mira la página de Coca-Cola.',
  ],
  cerveza: [
    'Comparamos cerveza rubia con alcohol. El estilo (lager, especial, extra) cambia el precio.',
    'Las versiones sin alcohol y 0,0 son otras referencias.',
    'Se vende en latas sueltas y packs: compara siempre por litro.',
  ],
  'zumo-de-naranja': [
    'Por norma, el «zumo» es solo fruta. El «néctar» lleva agua y a menudo azúcar añadido, y es más barato.',
    'El zumo a base de concentrado es el habitual en brik. El exprimido refrigerado cuesta más.',
    'Una vez abierto, va a la nevera.',
  ],
  'papel-higienico': [
    'Comparamos por rollo, pero no todos rinden igual: mira las capas y los metros por rollo.',
    'Un rollo «doble» o «XXL» puede equivaler a dos normales: haz la cuenta antes de decidir.',
    'Compara paquetes de tamaño parecido.',
  ],
  panettone: [
    'El clásico lleva fruta confitada y pasas; el de chocolate es otra variante. Aquí entran los dos.',
    'Mira en los ingredientes si lleva mantequilla o grasa vegetal.',
    'Se vende de 500 g a 1 kg: compara siempre por kilo.',
  ],
  'turron-blando': [
    'El turrón blando es el de Jijona. Las categorías «suprema» y «extra» indican cuánta almendra lleva: más en la suprema.',
    'Mira el porcentaje de almendra en la etiqueta: es lo que más cambia de unos a otros.',
    'Guárdalo en un sitio fresco y seco, sin la tableta abierta al aire.',
  ],
  'turron-duro': [
    'El turrón duro es el de Alicante. Las categorías «suprema» y «extra» indican cuánta almendra lleva: más en la suprema.',
    'Mira el porcentaje de almendra en la etiqueta: es lo que más cambia de unos a otros.',
    'Guárdalo en un sitio fresco y seco, bien envuelto.',
  ],
  mazapan: [
    'El mazapán es almendra y azúcar: mira el porcentaje de almendra en la etiqueta.',
    'El Mazapán de Toledo tiene Indicación Geográfica Protegida.',
    'Se vende en figuritas, pastas o anguilas: compara siempre por kilo.',
  ],
  polvorones: [
    'Mira la grasa que lleva: la tradicional es manteca de cerdo; hay versiones con grasa vegetal.',
    'Los Polvorones de Estepa tienen Indicación Geográfica Protegida.',
    'Polvorones y mantecados se parecen: el polvorón suele llevar almendra.',
  ],
  'turron-chocolate-crujiente': [
    'Mira el tipo de chocolate (con leche, negro) y el porcentaje de cacao en la etiqueta.',
    'Las versiones con frutos secos, sin azúcar o de sabores son otras referencias.',
    'Guárdalo en un sitio fresco: el chocolate se funde con el calor.',
  ],
  'cava-brut': [
    'De menos a más azúcar, el cava se clasifica en brut nature, extra brut, brut, extra seco, seco, semiseco y dulce.',
    'El cava es una denominación de origen: se elabora por el método tradicional, con una segunda fermentación en botella.',
    'Los cavas reserva y gran reserva pasan más tiempo en bodega y cuestan más: aquí no entran.',
  ],
  'cava-semiseco': [
    'De menos a más azúcar, el cava se clasifica en brut nature, extra brut, brut, extra seco, seco, semiseco y dulce.',
    'El semiseco es más dulce: es el que suele acompañar a los postres.',
    'El cava es una denominación de origen: se elabora por el método tradicional, con una segunda fermentación en botella.',
  ],
  'langostinos-cocidos': [
    'En los congelados, mira el peso neto escurrido: el glaseado (la capa de hielo) no cuenta como producto.',
    'El calibre indica cuántas piezas hay por kilo: cuantas menos, más grandes y más caros.',
    'Descongélalos en la nevera, nunca a temperatura ambiente.',
  ],
  // Platos preparados (2026-12-18).
  'tortilla-de-patata': [
    'Mira la lista de ingredientes: el porcentaje de patata y si lleva huevo fresco o huevo líquido pasteurizado cambia mucho de una marca a otra.',
    'Las tortillas refrigeradas tienen fecha de caducidad, no de consumo preferente: una vez abiertas, guárdalas en la nevera y sigue el plazo del envase.',
    'Muchas son «poco hechas» a propósito: unos minutos en la sartén o en el microondas terminan de cuajarlas.',
  ],
  'lasana-de-carne': [
    'Compara por kilo: hay bandejas de una ración (unos 300 g) y familiares de casi un kilo.',
    'Las congeladas aguantan meses en el congelador; las refrigeradas, pocos días. El precio por kilo no siempre favorece a la congelada.',
    'Mira el porcentaje de carne en los ingredientes: es lo que más diferencia una lasaña barata de una cara.',
  ],
  'canelones-de-carne': [
    'Compara por kilo y no por unidades: el peso de cada canelón cambia mucho de una marca a otra.',
    'Los de carne asada (receta catalana) suelen llevar cerdo, pollo y ternera; los de carne picada, a menudo solo cerdo. Mira los ingredientes.',
    'Los congelados se pueden hornear sin descongelar: el tiempo de horno va en el envase.',
  ],
  'croquetas-de-jamon': [
    'Fíjate en el porcentaje de jamón de la lista de ingredientes: en las más baratas puede ser muy bajo.',
    '«Jamón ibérico» en el nombre exige que el jamón sea ibérico, pero no dice cuánto lleva: el porcentaje va en los ingredientes.',
    'Fríelas sin descongelar y en aceite bien caliente, o usa la versión «horneable» si vas a hacerlas en el horno o en la freidora de aire.',
  ],
  'ensaladilla-rusa': [
    'La ensaladilla con mayonesa es un producto delicado: mantenla siempre en la nevera y respeta la fecha de caducidad.',
    'Compara por kilo: hay tarrinas de 250 g y bandejas familiares de 800 g o más.',
    'Algunas cadenas venden también la ensaladilla al peso en el mostrador; ese precio no siempre aparece en la tienda online.',
  ],
  'pollo-asado': [
    'El pollo asado se vende al peso o por pieza de peso aproximado: el importe final depende de lo que pese tu pollo.',
    'Cuando lo compras recién hecho en la tienda, el precio por kilo de la web es orientativo: algunas cadenas lo venden solo en determinadas tiendas y horas.',
    'Si no lo vas a comer enseguida, enfríalo y guárdalo en la nevera antes de dos horas.',
  ],
  'paella-preparada': [
    'Compara por kilo: las bandejas individuales de 250 g salen mucho más caras por kilo que las familiares.',
    'Revisa si es refrigerada (dura pocos días) o congelada, y cuántas raciones indica el envase.',
    'Mira el porcentaje de arroz y de marisco o carne en los ingredientes: dos paellas «mixtas» pueden ser muy distintas.',
  ],
  'pizza-barbacoa': [
    'Las pizzas refrigeradas duran pocos días; las congeladas, meses. Compara las dos por kilo antes de decidir.',
    'El peso de la pizza cambia mucho (de 300 a 600 g): por kilo se ve cuál es de verdad más barata.',
    'Hornéala sobre la rejilla y no en bandeja si quieres la base crujiente; el tiempo y la temperatura van en el envase.',
  ],
  sushi: [
    'El sushi del supermercado se hace cada día y caduca pronto: cómpralo el mismo día que lo vayas a comer y guárdalo en la nevera.',
    'Compara por kilo: las bandejas pesan entre 150 y 600 gramos y el número de piezas no dice cuánto pesa cada una.',
    'El pescado que se vende para comer crudo tiene que haberse congelado antes, por el anisakis: lo exige la normativa europea de higiene (Reglamento (CE) 853/2004).',
  ],
  'salmon-ahumado': [
    'Compara por kilo: los sobres de 80 o 100 g salen bastante más caros por kilo que las bandejas de 300 g o más.',
    'Mira el origen y la especie en la etiqueta: el salmón atlántico de Noruega es el más común; el salvaje del Pacífico cuesta más.',
    'Es un producto refrigerado: respeta la fecha de caducidad y, una vez abierto, consúmelo en pocos días.',
  ],
  'solomillo-de-cerdo': [
    'Un solomillo de cerdo pesa entre 400 y 600 gramos: para cuatro personas suelen bastar dos piezas.',
    'Los solomillos ya adobados o rellenos cuestan más por kilo; comprarlo natural y adobarlo en casa sale más barato.',
    'Si lo compras con antelación, congélalo en su envase: así evitas pagar el precio de los últimos días antes de Navidad.',
  ],
  'jamon-serrano': [
    'Compara por kilo: los sobres pequeños de lonchas finas son los más caros por kilo; las bandejas de 250 o 500 g, los más baratos.',
    'La etiqueta dice la curación («bodega», «reserva», «gran reserva»): más meses suele significar más precio.',
    'Sácalo de la nevera un rato antes de servirlo: a temperatura ambiente se nota más el sabor.',
  ],
};

// Artículo de cada producto, para escribir bien las frases y preguntas
// («¿Cuánto cuestan los huevos en Lidl?», «¿Cuánto cuesta el agua…?»).
export const PRECIOS_ARTICULO = {
  'leche-entera': 'la', 'leche-semidesnatada': 'la', 'leche-sin-lactosa': 'la', huevos: 'los', 'yogur-natural': 'el',
  mantequilla: 'la', 'queso-rallado': 'el', 'aceite-de-oliva-virgen-extra': 'el', 'aceite-de-girasol': 'el',
  'arroz-redondo': 'el', macarrones: 'los', espaguetis: 'los', 'tomate-frito': 'el', 'atun-en-aceite': 'el',
  'galletas-maria': 'las', 'cafe-molido': 'el', 'cacao-soluble': 'el', azucar: 'el', 'harina-de-trigo': 'la',
  'garbanzos-cocidos': 'los', lentejas: 'las', 'pan-de-molde': 'el', 'jamon-cocido': 'el', 'pechuga-de-pollo': 'la',
  platanos: 'los', patatas: 'las', 'agua-mineral': 'el', 'coca-cola': 'la', 'refresco-de-cola': 'el', cerveza: 'la',
  'zumo-de-naranja': 'el', 'papel-higienico': 'el', panettone: 'el', 'turron-blando': 'el', mazapan: 'el',
  polvorones: 'los', 'turron-duro': 'el', 'cava-brut': 'el', 'cava-semiseco': 'el', 'langostinos-cocidos': 'los',
  'turron-chocolate-crujiente': 'el', 'tortilla-de-patata': 'la', 'lasana-de-carne': 'la', 'canelones-de-carne': 'los',
  'croquetas-de-jamon': 'las', 'ensaladilla-rusa': 'la', 'pollo-asado': 'el', 'paella-preparada': 'la', 'pizza-barbacoa': 'la',
  sushi: 'el', 'salmon-ahumado': 'el', 'solomillo-de-cerdo': 'el', 'jamon-serrano': 'el',
};
