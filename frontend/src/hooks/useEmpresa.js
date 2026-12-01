import { useEffect, useState } from 'react';
<<<<<<< HEAD
import { API_URL } from '../utils/api';
=======
<<<<<<< HEAD
import { API_URL } from '../utils/api';
=======
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14

let cache = null;
let inflight = null;

<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
const URL_EMPRESA = `${API_URL}empresa`;

function cargarEmpresa() {
  if (cache) return Promise.resolve(cache);
  if (!inflight) {
    inflight = fetch(URL_EMPRESA)
      .then((r) => r.json())
      .then((d) => {
        if (d?.success && d.datos) cache = d.datos;
        return cache;
      })
      .catch(() => null)
      .finally(() => { inflight = null; });
  }
  return inflight;
}
<<<<<<< HEAD
=======
=======
const API = `http://${typeof window !== 'undefined' ? window.location.hostname : 'localhost'}:8000/index.php?url=empresa`;
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14

export function useEmpresa() {
  const [empresa, setEmpresa] = useState(cache);

  useEffect(() => {
<<<<<<< HEAD
    let vivo = true;
    cargarEmpresa().then((d) => { if (vivo && d) setEmpresa(d); });
    return () => { vivo = false; };
=======
<<<<<<< HEAD
    let vivo = true;
    cargarEmpresa().then((d) => { if (vivo && d) setEmpresa(d); });
    return () => { vivo = false; };
=======
    if (cache) { setEmpresa(cache); return; }
    if (!inflight) {
      inflight = fetch(API)
        .then((r) => r.json())
        .then((d) => {
          cache = d?.success ? d.datos : null;
          return cache;
        })
        .catch(() => null)
        .finally(() => { inflight = null; });
    }
    inflight.then((d) => { if (d) setEmpresa(d); });
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
  }, []);

  return empresa;
}

export function nombreEmpresa(empresa) {
  return empresa?.nombre_comercial || empresa?.razon_social || 'Empresa';
}
