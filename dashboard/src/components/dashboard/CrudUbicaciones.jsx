import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../../services/api';
import { useDebounce } from '../../hooks/useDebounce';
import { useConfirm } from '../ui/ConfirmProvider';
import { useToast } from '../ui/ToastProvider';
import Boton from '../ui/Boton';
import Modal from '../ui/Modal';
import { BarraFiltros, Buscador } from '../ui/BarraFiltros';
import { Campo, Input, Select } from '../ui/Campo';
import { Acciones, BadgeEstado, Tabla, Td, Th } from '../ui/Tabla';
import { exportarExcel, exportarPDF } from '../../utils/reportes';
import { fmtNumero } from '../../utils/formato';

const vacio = { almacen_id: '', padre_id: '', idtipo_ubicacion: '', codigo: '', nombre: '' };

const esTipoGeneral = (tipo) =>
  String(tipo?.prefijo || '').toUpperCase() === 'GEN' ||
  String(tipo?.nombre || '').toLowerCase() === 'general';

const esUbicacionGeneral = (ubicacion) =>
  Number(ubicacion?.es_default) === 1 ||
  String(ubicacion?.tipo_prefijo || '').toUpperCase() === 'GEN' ||
  String(ubicacion?.tipo_ubicacion || '').toLowerCase() === 'general';

const CrudUbicaciones = () => {
  const confirmar = useConfirm();
  const toast = useToast();

  const [almacenes, setAlmacenes] = useState([]);
  const [tipos, setTipos] = useState([]);
  const [ubicaciones, setUbicaciones] = useState([]);
  const [ubicacionesAlmacen, setUbicacionesAlmacen] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [filtros, setFiltros] = useState({ q: '', almacen: '', tipo: '', estatus: '' });
  const [form, setForm] = useState(vacio);
  const [editando, setEditando] = useState(null);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [sugerencia, setSugerencia] = useState(null);
  const [codigoAuto, setCodigoAuto] = useState(true);
  const [nombreAuto, setNombreAuto] = useState(true);

  const qDebounced = useDebounce(filtros.q);

  useEffect(() => {
    Promise.all([
      api.get('almacenes'),
      api.get('ubicaciones/tipos'),
    ]).then(([resAlmacenes, resTipos]) => {
      setAlmacenes(resAlmacenes.datos || []);
      setTipos(resTipos.datos || []);
    });
  }, []);

  const cargar = useCallback(async () => {
    setCargando(true);
    const params = new URLSearchParams({ todos: '1' });
    if (qDebounced) params.append('q', qDebounced);
    if (filtros.almacen !== '') params.append('almacen', filtros.almacen);
    if (filtros.tipo !== '') params.append('tipo', filtros.tipo);
    if (filtros.estatus !== '') params.append('estatus', filtros.estatus);

    const res = await api.get('ubicaciones', params.toString());
    if (res.success) {
      setUbicaciones(res.datos || []);
    } else {
      toast.error(res.error || 'No se pudieron cargar las ubicaciones');
    }
    setCargando(false);
  }, [qDebounced, filtros.almacen, filtros.tipo, filtros.estatus, toast]);

  useEffect(() => { cargar(); }, [cargar]);

  // Ubicaciones del almacén seleccionado en el formulario (para padre y vista previa).
  useEffect(() => {
    if (!modalAbierto || !form.almacen_id) {
      setUbicacionesAlmacen([]);
      return;
    }

    let activo = true;
    api.get('ubicaciones', `almacen=${form.almacen_id}&todos=1`).then((res) => {
      if (activo && res.success) setUbicacionesAlmacen(res.datos || []);
    });

    return () => { activo = false; };
  }, [modalAbierto, form.almacen_id]);

  // Sugerencia automática de código y nombre al crear.
  useEffect(() => {
    if (!modalAbierto || editando || !form.almacen_id || !form.idtipo_ubicacion) return;

    let activo = true;
    const params = new URLSearchParams({
      almacen: form.almacen_id,
      tipo: form.idtipo_ubicacion,
    });
    if (form.padre_id) params.append('padre', form.padre_id);

    api.get('ubicaciones/sugerir', params.toString()).then((res) => {
      if (activo && res.success) setSugerencia(res.datos || null);
    });

    return () => { activo = false; };
  }, [modalAbierto, editando, form.almacen_id, form.idtipo_ubicacion, form.padre_id]);

  useEffect(() => {
    if (!sugerencia) return;
    setForm((prev) => ({
      ...prev,
      codigo: codigoAuto ? (sugerencia.codigo || '') : prev.codigo,
      nombre: nombreAuto ? (sugerencia.nombre || '') : prev.nombre,
    }));
  }, [sugerencia, codigoAuto, nombreAuto]);

  const abrirCrear = (padre = null) => {
    if (padre && esUbicacionGeneral(padre)) {
      toast.error('El nivel General no admite subniveles.');
      return;
    }

    const almacenInicial = padre?.almacen_id || filtros.almacen || almacenes[0]?.id || '';
    if (!almacenInicial) {
      toast.error('Primero debes crear un almacén');
      return;
    }

    const ordenPadre = padre ? Number(padre.tipo_orden) : -1;
    const tipoInicial = padre
      ? (tipos.find((t) => Number(t.orden) > ordenPadre) || tipos.find((t) => Number(t.id) === Number(padre.idtipo_ubicacion)) || tipos[0])
      : (tipos.find((t) => Number(t.orden) > 0) || tipos[0]);

    setEditando(null);
    setSugerencia(null);
    setCodigoAuto(true);
    setNombreAuto(true);
    setForm({
      ...vacio,
      almacen_id: String(almacenInicial),
      padre_id: padre ? String(padre.id) : '',
      idtipo_ubicacion: tipoInicial ? String(tipoInicial.id) : '',
    });
    setModalAbierto(true);
  };

  const abrirEditar = (ubicacion) => {
    setEditando(ubicacion);
    setSugerencia(null);
    setCodigoAuto(false);
    setNombreAuto(false);
    setForm({
      almacen_id: String(ubicacion.almacen_id),
      padre_id: ubicacion.padre_id ? String(ubicacion.padre_id) : '',
      idtipo_ubicacion: String(ubicacion.idtipo_ubicacion),
      codigo: ubicacion.codigo || '',
      nombre: ubicacion.nombre || '',
    });
    setModalAbierto(true);
  };

  const guardar = async (e) => {
    e.preventDefault();
    if (!form.almacen_id || !form.idtipo_ubicacion || !form.nombre.trim()) {
      toast.error('Almacén, nivel y nombre son obligatorios');
      return;
    }

    const tipoActual = tipos.find((t) => String(t.id) === String(form.idtipo_ubicacion));
    const payload = {
      almacen_id: Number(form.almacen_id),
      padre_id: esTipoGeneral(tipoActual) ? null : (form.padre_id || null),
      idtipo_ubicacion: Number(form.idtipo_ubicacion),
      codigo: form.codigo.trim().toUpperCase(),
      nombre: form.nombre.trim(),
    };

    setGuardando(true);
    const res = editando
      ? await api.put('ubicaciones', editando.id, payload)
      : await api.post('ubicaciones', payload);
    setGuardando(false);

    if (!res.success) {
      toast.error(res.error || (res.errores || []).join('. ') || 'No se pudo guardar la ubicación');
      return;
    }

    toast.exito(editando ? 'Ubicación actualizada correctamente' : 'Ubicación creada correctamente');
    setModalAbierto(false);
    setForm(vacio);
    setEditando(null);
    cargar();
  };

  const desactivar = async (ubicacion) => {
    if (!ubicacion.puede_desactivar) {
      toast.error(Number(ubicacion.es_default) === 1
        ? 'La ubicación General del almacén no se puede desactivar.'
        : 'No se puede desactivar: tiene subniveles, inventario o referencias vinculadas.');
      return;
    }

    const ok = await confirmar({
      titulo: 'Desactivar ubicación',
      mensaje: `¿Deseas desactivar la ubicación "${ubicacion.ruta_nombre || ubicacion.ruta}"?`,
      variante: 'advertencia',
      textoConfirmar: 'Sí, desactivar',
      detalle: [
        'Solo se permite en hojas sin inventario ni referencias en uso.',
        'Podrás reactivarla más adelante.',
      ],
    });
    if (!ok) return;

    const res = await api.delete('ubicaciones', ubicacion.id);
    if (!res.success) {
      toast.error(res.error || 'No se pudo desactivar la ubicación');
      return;
    }
    toast.exito('Ubicación desactivada');
    cargar();
  };

  const reactivar = async (ubicacion) => {
    const ok = await confirmar({
      titulo: 'Reactivar ubicación',
      mensaje: `¿Deseas reactivar la ubicación "${ubicacion.ruta_nombre || ubicacion.ruta}"?`,
      variante: 'exito',
      textoConfirmar: 'Sí, reactivar',
    });
    if (!ok) return;

    const res = await api.put('ubicaciones', ubicacion.id, { idestatus: 1 });
    if (!res.success) {
      toast.error(res.error || 'No se pudo reactivar la ubicación');
      return;
    }
    toast.exito('Ubicación reactivada');
    cargar();
  };

  const eliminar = async (ubicacion) => {
    if (!ubicacion.puede_eliminar) {
      toast.error('No se puede eliminar: la rama tiene stock, referencias en uso o es la General.');
      return;
    }

    const rama = Number(ubicacion.total_descendientes || 0);
    const totalEliminar = rama + 1;
    const inventarioCero = Number(ubicacion.inventario_cero_subarbol || 0);

    const ok = await confirmar({
      titulo: rama > 0 ? 'Eliminar rama de ubicaciones' : 'Eliminar ubicación definitivamente',
      mensaje: rama > 0
        ? `Se eliminará la rama "${ubicacion.ruta_nombre || ubicacion.ruta}" y sus ${rama} subnivel(es) de forma permanente.`
        : `Esta acción eliminará la ubicación "${ubicacion.ruta_nombre || ubicacion.ruta}" de forma permanente.`,
      variante: 'peligro',
      textoConfirmar: rama > 0 ? 'Sí, eliminar rama' : 'Sí, eliminar',
      detalle: [
        'No se puede deshacer.',
        rama > 0
          ? `Se eliminarán ${totalEliminar} ubicaciones en total.`
          : 'Se eliminará solo esta ubicación.',
        inventarioCero > 0
          ? `Se limpiarán ${inventarioCero} registro(s) de inventario en cero.`
          : null,
        'Solo se permite porque la rama no tiene stock ni referencias en uso.',
      ].filter(Boolean),
      checkLabel: 'Entiendo que esta acción es permanente y no se puede deshacer.',
    });
    if (!ok) return;

    const res = await api.delete('ubicaciones', ubicacion.id, 'fisico=1');
    if (!res.success) {
      toast.error(res.error || 'No se pudo eliminar la ubicación');
      return;
    }
    const eliminadas = Number(res.datos?.eliminadas || 1);
    toast.exito(eliminadas > 1 ? `Rama eliminada: ${eliminadas} ubicaciones` : 'Ubicación eliminada definitivamente');
    cargar();
  };

  const limpiar = () => setFiltros({ q: '', almacen: '', tipo: '', estatus: '' });
  const hayFiltros = filtros.q !== '' || filtros.almacen !== '' || filtros.tipo !== '' || filtros.estatus !== '';

  const exportar = (tipo) => {
    const sangria = (r) => '— '.repeat(Math.max(0, Number(r.profundidad) || 0));
    const cols = [
      { header: 'Ubicación', valor: (r) => `${sangria(r)}${r.ruta_nombre || r.ruta}` },
      { header: 'Ruta técnica', valor: (r) => r.ruta },
      { header: 'Tipo', valor: (r) => r.tipo_ubicacion || '' },
      { header: 'Código', valor: (r) => r.codigo },
      { header: 'Almacén', valor: (r) => r.almacen_codigo || '' },
      { header: 'Stock directo', valor: (r) => Number(r.unidades || 0) },
      { header: 'Stock subárbol', valor: (r) => Number(r.unidades_subarbol || 0) },
      { header: 'Productos', valor: (r) => Number(r.productos_subarbol || 0) },
      { header: 'Estado', valor: (r) => Number(r.idestatus) === 1 ? 'Activa' : 'Inactiva' },
    ];
    const filtrosRep = [];
    if (filtros.q) filtrosRep.push({ label: 'Búsqueda', value: filtros.q });
    if (filtros.almacen) filtrosRep.push({ label: 'Almacén', value: almacenes.find((a) => String(a.id) === String(filtros.almacen))?.codigo || filtros.almacen });
    if (filtros.tipo) filtrosRep.push({ label: 'Tipo', value: tipos.find((t) => String(t.id) === String(filtros.tipo))?.nombre || filtros.tipo });
    if (filtros.estatus !== '') filtrosRep.push({ label: 'Estatus', value: filtros.estatus === '1' ? 'Activa' : 'Inactiva' });
    if (tipo === 'excel') exportarExcel({ nombre: 'reporte_ubicaciones', hoja: 'Ubicaciones', titulo: 'Reporte de Ubicaciones', filtros: filtrosRep, columnas: cols, filas: ubicaciones, orientacion: 'landscape' });
    else exportarPDF({ nombre: 'reporte_ubicaciones', titulo: 'Reporte de Ubicaciones', filtros: filtrosRep, columnas: cols, filas: ubicaciones, orientacion: 'landscape' });
  };

  const opcionesPadre = useMemo(() => ubicacionesAlmacen
    .filter((u) => Number(u.idestatus) === 1)
    .filter((u) => !esUbicacionGeneral(u))
    .filter((u) => {
      if (!editando) return true;
      if (u.id === editando.id) return false;
      return !String(u.ruta || '').startsWith(`${editando.ruta}/`);
    })
    .sort((a, b) => String(a.ruta || '').localeCompare(String(b.ruta || ''))), [ubicacionesAlmacen, editando]);

  const padreSeleccionado = ubicacionesAlmacen.find((u) => String(u.id) === String(form.padre_id));
  const almacenSeleccionado = almacenes.find((a) => String(a.id) === String(form.almacen_id));
  const rutaPreview = [
    almacenSeleccionado?.nombre,
    padreSeleccionado ? (padreSeleccionado.ruta_nombre || padreSeleccionado.ruta) : null,
    form.nombre || '…',
  ].filter(Boolean).join(' › ');

  const tiposOrdenados = [...tipos].sort((a, b) => Number(a.orden) - Number(b.orden));
  const hayGeneral = ubicacionesAlmacen.some((u) => esUbicacionGeneral(u));
  const tipoSeleccionado = tiposOrdenados.find((t) => String(t.id) === String(form.idtipo_ubicacion));
  const esNivelGeneral = esTipoGeneral(tipoSeleccionado);
  const convirtiendoGeneral = Boolean(editando && Number(editando.es_default) === 1 && !esNivelGeneral);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-black text-gray-900 dark:text-white">Ubicaciones</h2>
          <p className="text-[11px] text-gray-500 mt-0.5">Dirección física dentro de cada almacén</p>
        </div>
        <div className="flex items-center gap-2">
          <Boton variante="neutral" icono="excel" onClick={() => exportar('excel')}>Excel</Boton>
          <Boton variante="neutral" icono="pdf" onClick={() => exportar('pdf')}>PDF</Boton>
          <Boton variante="primario" icono="mas" onClick={() => abrirCrear()}>Nueva Ubicación</Boton>
        </div>
      </div>

      <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/40 p-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[10px] font-black uppercase tracking-wider text-gray-500">Escala sugerida</span>
          {tiposOrdenados.map((t, idx) => (
            <span key={t.id} className="inline-flex items-center gap-1.5">
              {idx > 0 && <span className="text-gray-400 dark:text-gray-600">›</span>}
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${Number(t.orden) === 0 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400' : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'}`}>
                {t.nombre}
              </span>
            </span>
          ))}
        </div>
        <p className="text-[10px] text-gray-500 mt-2">General es el nivel base y no admite subniveles. Los demás niveles se sugieren, no se bloquean.</p>
      </div>

      <BarraFiltros
        total={ubicaciones.length}
        etiqueta="ubicaciones"
        onLimpiar={limpiar}
        puedeLimpiar={hayFiltros}
      >
        <Buscador
          valor={filtros.q}
          onChange={(q) => setFiltros({ ...filtros, q })}
          placeholder="Buscar por nombre, código o ruta..."
          className="col-span-2 md:w-64"
        />
        <Select
          value={filtros.almacen}
          onChange={(e) => setFiltros({ ...filtros, almacen: e.target.value })}
          className="md:w-48"
        >
          <option value="">Todos los almacenes</option>
          {almacenes.map((a) => <option key={a.id} value={a.id}>{a.codigo} · {a.nombre}</option>)}
        </Select>
        <Select
          value={filtros.tipo}
          onChange={(e) => setFiltros({ ...filtros, tipo: e.target.value })}
          className="md:w-40"
        >
          <option value="">Todos los niveles</option>
          {tiposOrdenados.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
        </Select>
        <Select
          value={filtros.estatus}
          onChange={(e) => setFiltros({ ...filtros, estatus: e.target.value })}
          className="md:w-40"
        >
          <option value="">Todos los estados</option>
          <option value="1">Activas</option>
          <option value="2">Inactivas</option>
        </Select>
      </BarraFiltros>

      <Tabla
        colSpan={9}
        cargando={cargando}
        vacio={ubicaciones.length === 0}
        textoVacio="No hay ubicaciones para los filtros seleccionados."
        minWidth="min-w-[900px]"
        cabecera={
          <>
            <Th>Ubicación</Th>
            <Th>Tipo</Th>
            <Th>Código</Th>
            <Th>Almacén</Th>
            <Th align="right">Stock directo</Th>
            <Th align="right">Stock subárbol</Th>
            <Th align="right">Productos</Th>
            <Th>Estado</Th>
            <Th align="center">Acciones</Th>
          </>
        }
      >
        {ubicaciones.map((ubicacion) => {
          const activa = Number(ubicacion.idestatus) === 1;
          const nivel = Math.max(0, Number(ubicacion.profundidad) || 0);
          return (
            <tr key={ubicacion.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors">
              <Td>
                <div style={{ paddingLeft: `${nivel * 18}px` }} className="flex items-start gap-2">
                  <span className={`mt-1 w-1.5 h-1.5 rounded-full shrink-0 ${Number(ubicacion.es_default) === 1 ? 'bg-emerald-500' : 'bg-gray-300 dark:bg-gray-600'}`} />
                  <div className="min-w-0">
                    <div className="font-bold text-gray-900 dark:text-white truncate">{ubicacion.nombre}</div>
                    <div className="text-[10px] text-gray-500 truncate" title={ubicacion.ruta_nombre || ubicacion.ruta}>
                      {ubicacion.ruta_nombre || ubicacion.ruta}
                    </div>
                    {Number(ubicacion.total_descendientes) > 0 && (
                      <span className="text-[9px] font-semibold text-cyan-600 dark:text-cyan-400">
                        {fmtNumero(ubicacion.total_descendientes)} subnivel(es)
                      </span>
                    )}
                    {Number(ubicacion.es_default) === 1 && (
                      <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Predeterminada</span>
                    )}
                  </div>
                </div>
              </Td>
              <Td className="text-gray-400 whitespace-nowrap">{ubicacion.tipo_ubicacion}</Td>
              <Td className="font-mono text-[10px] text-cyan-500">{ubicacion.codigo}</Td>
              <Td className="text-gray-400">{ubicacion.almacen_codigo}</Td>
              <Td align="right" className="font-bold text-gray-900 dark:text-white">{fmtNumero(ubicacion.unidades || 0)}</Td>
              <Td align="right" className="font-bold text-cyan-600 dark:text-cyan-400">{fmtNumero(ubicacion.unidades_subarbol || 0)}</Td>
              <Td align="right" className="text-gray-400">{fmtNumero(ubicacion.productos_subarbol || 0)}</Td>
              <Td><BadgeEstado activo={activa} activoLabel="Activa" inactivoLabel="Inactiva" /></Td>
              <Td align="center"><Acciones>
                  <Boton tamano="sm" variante="neutral" icono="editar" onClick={() => abrirEditar(ubicacion)} title="Editar" aria-label="Editar"></Boton>
                  <Boton
                    tamano="sm"
                    variante="info"
                    icono="mas"
                    disabled={esUbicacionGeneral(ubicacion)}
                    onClick={() => abrirCrear(ubicacion)}
                    title={esUbicacionGeneral(ubicacion) ? 'El nivel General no admite subniveles.' : 'Agregar una ubicación dentro de esta'}
                    aria-label="Agregar dentro"></Boton>
                  {activa ? (
                    <Boton
                      tamano="sm"
                      variante="advertencia"
                      icono="poder"
                      disabled={!ubicacion.puede_desactivar}
                      title={!ubicacion.puede_desactivar
                        ? (Number(ubicacion.es_default) === 1
                            ? 'La ubicación General no se puede desactivar.'
                            : 'Tiene subniveles, inventario o referencias vinculadas.')
                        : 'Desactivar'}
                      onClick={() => desactivar(ubicacion)}
                      aria-label="Desactivar"
                    ></Boton>
                  ) : (
                    <Boton tamano="sm" variante="exito" icono="refrescar" onClick={() => reactivar(ubicacion)} title="Reactivar" aria-label="Reactivar"></Boton>
                  )}
                  <Boton
                    tamano="sm"
                    variante="peligro"
                    icono="papelera"
                    disabled={!ubicacion.puede_eliminar}
                    title={!ubicacion.puede_eliminar
                      ? 'La rama tiene stock, referencias en uso o es la General.'
                      : (Number(ubicacion.total_descendientes) > 0 ? 'Eliminar esta rama completa' : 'Eliminar')}
                    onClick={() => eliminar(ubicacion)}
                    aria-label="Eliminar"></Boton>
                </Acciones>
              </Td>
            </tr>
          );
        })}
      </Tabla>

      {modalAbierto && (
        <Modal
          titulo={editando ? 'Editar ubicación' : 'Nueva ubicación'}
          subtitulo={editando ? `Ruta actual: ${editando.ruta_nombre || editando.ruta}` : 'Elige el nivel y el lugar donde se guardará'}
          icono="ubicacion"
          onClose={() => setModalAbierto(false)}
          maxW="max-w-2xl"
          footer={
            <>
              <Boton variante="neutral" onClick={() => setModalAbierto(false)}>
                Cancelar
              </Boton>
              <Boton type="submit" form="form-ubicacion" variante="exito" icono="guardar" cargando={guardando}>
                {editando ? 'Guardar cambios' : 'Crear ubicación'}
              </Boton>
            </>
          }
        >
          <form id="form-ubicacion" onSubmit={guardar} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Campo
                label="Almacén"
                required
                hint={editando ? 'El almacén no se puede cambiar al editar.' : undefined}
              >
                <Select
                  required
                  disabled={Boolean(editando)}
                  value={form.almacen_id}
                  onChange={(e) => setForm({ ...form, almacen_id: e.target.value, padre_id: '' })}
                >
                  <option value="">Selecciona...</option>
                  {almacenes.map((a) => <option key={a.id} value={a.id}>{a.codigo} · {a.nombre}</option>)}
                </Select>
              </Campo>
              <Campo
                label="Nivel"
                required
                hint={esNivelGeneral ? 'Nivel base: no tiene padre ni admite subniveles.' : tipoSeleccionado?.descripcion}
              >
                <Select
                  required
                  value={form.idtipo_ubicacion}
                  onChange={(e) => {
                    const id = e.target.value;
                    const tipo = tiposOrdenados.find((t) => String(t.id) === String(id));
                    setForm({ ...form, idtipo_ubicacion: id, padre_id: esTipoGeneral(tipo) ? '' : form.padre_id });
                  }}
                >
                  <option value="">Selecciona...</option>
                  {tiposOrdenados.map((t) => {
                    const bloqueada = esTipoGeneral(t) && hayGeneral && !editando;
                    return (
                      <option key={t.id} value={t.id} disabled={bloqueada}>
                        {t.nombre}{bloqueada ? ' (ya existe)' : ''}
                      </option>
                    );
                  })}
                </Select>
              </Campo>
            </div>

            <Campo
              label="Ubicación padre"
              hint={esNivelGeneral
                ? 'El nivel General es una raíz y no admite subniveles.'
                : 'Déjalo vacío para crear una raíz. El listado muestra la ruta legible y su nivel.'}
            >
              <Select
                disabled={esNivelGeneral}
                value={esNivelGeneral ? '' : form.padre_id}
                onChange={(e) => setForm({ ...form, padre_id: e.target.value })}
              >
                <option value="">Sin padre (raíz)</option>
                {opcionesPadre.map((u) => (
                  <option key={u.id} value={u.id}>
                    {'— '.repeat(Math.max(0, Number(u.profundidad) || 0))}{u.ruta_nombre || u.ruta} · {u.tipo_ubicacion}
                  </option>
                ))}
              </Select>
            </Campo>

            <div className="rounded-xl border border-cyan-200 bg-cyan-50/70 px-3 py-2.5 dark:border-cyan-500/20 dark:bg-cyan-500/5">
              <span className="text-[9px] font-black uppercase tracking-wider text-cyan-700 dark:text-cyan-400">Vista previa</span>
              <p className="text-xs font-semibold text-gray-900 dark:text-white mt-0.5 break-words">{rutaPreview}</p>
            </div>

            {convirtiendoGeneral && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2.5 dark:border-amber-500/20 dark:bg-amber-500/5">
                <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                  Al cambiar el nivel, esta ubicación dejará de ser la General predeterminada del almacén y pasará a comportarse como un nivel normal.
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Campo label="Código" hint={codigoAuto ? 'Generado automáticamente. Puedes editarlo.' : 'Código personalizado.'}>
                <div className="flex items-center gap-2">
                  <Input
                    value={form.codigo}
                    onChange={(e) => { setCodigoAuto(false); setForm({ ...form, codigo: e.target.value.toUpperCase() }); }}
                    placeholder="PAS-02"
                    className="font-mono uppercase"
                  />
                  {!editando && (
                    <Boton
                      type="button"
                      variante="neutral"
                      tamano="sm"
                      onClick={() => setCodigoAuto(true)}
                      title="Volver a generar el código automático"
                    >
                      Auto
                    </Boton>
                  )}
                </div>
              </Campo>
              <Campo label="Nombre" required hint={nombreAuto ? 'Sugerido según el nivel. Puedes editarlo.' : undefined}>
                <div className="flex items-center gap-2">
                  <Input
                    required
                    value={form.nombre}
                    onChange={(e) => { setNombreAuto(false); setForm({ ...form, nombre: e.target.value }); }}
                    placeholder="Pasillo 2"
                  />
                  {!editando && (
                    <Boton
                      type="button"
                      variante="neutral"
                      tamano="sm"
                      onClick={() => setNombreAuto(true)}
                      title="Volver a generar el nombre sugerido"
                    >
                      Auto
                    </Boton>
                  )}
                </div>
              </Campo>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default CrudUbicaciones;
