const url = "https://script.google.com/macros/s/AKfycbyLdWUBU0CUOAnIaZyDwT0L2bA9dKxzuoaihNubChyX_iBl5dDt-gk-XfuJqX1lPijfIg/exec";

async function test() {
  try {
    const res = await fetch(url, {
      method: 'POST',
      body: JSON.stringify({ action: "CREATE_VIVERO", payload: { nombre: "Test Vivero", ubicacion: "Sector 1", responsable: "Juan", activo: true }})
    });
    console.log("STATUS:", res.status);
    console.log("OK:", res.ok);
    const text = await res.text();
    console.log("RESPONSE:", text);
  } catch(e) {
    console.error("ERROR:", e);
  }
}

test();
