# FraganziaEssences - Proyecto listo
Archivos incluidos:
- index.html
- styles.css
- script.js
- generate_products.py  (usa tus archivos .txt para generar products/products.json)
- products/products.json (ejemplo pequeño)
- images/placeholder.jpg, images/logo.png

Instrucciones rápidas:
1. Descomprime este ZIP.
2. Opcional: pega tus listas (hombres.txt, mujeres.txt, arabes.txt) y ejecuta `python3 generate_products.py` para crear `products/products.json`.
3. Ejecuta un servidor local desde la carpeta del proyecto:
   `python -m http.server 8000`
   y abre `http://localhost:8000`
4. Para editar precios desde la UI: haz click en 🔒 y pon la contraseña: `fraganzia123`. Luego en cada producto aparecerá "Editar".
5. Para cambiar el número de WhatsApp modifica la constante WHATSAPP_PHONE en script.js (sin +), por ejemplo: "5493415499532".

Si tenés preguntas o querés que incluya todos los productos directamente en products.json, avisame y te lo agrego.
