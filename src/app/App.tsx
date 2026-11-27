import { Navigate, Outlet, Route, Routes, useParams } from 'react-router'
import { ProveedorDatos } from '../data/DatosContext.tsx'
import { ElegirTrabajador } from '../features/captura/ElegirTrabajador.tsx'
import { MiSemana } from '../features/captura/MiSemana.tsx'
import { NuevoRegistro } from '../features/captura/NuevoRegistro.tsx'
import { Inicio } from '../features/inicio/Inicio.tsx'
import { DetalleLote } from '../features/lotes/DetalleLote.tsx'
import { Lotes } from '../features/lotes/Lotes.tsx'
import { PagoSemanal } from '../features/pagos/PagoSemanal.tsx'
import { Tarifas } from '../features/pagos/Tarifas.tsx'
import { CatalogoClientes } from '../features/pedidos/CatalogoClientes.tsx'
import { DetalleCliente } from '../features/pedidos/DetalleCliente.tsx'
import { DetallePedido } from '../features/pedidos/DetallePedido.tsx'
import { Portal } from '../features/portal/Portal.tsx'
import { CatalogoEnLinea } from '../features/web/CatalogoEnLinea.tsx'
import { Solicitudes } from '../features/web/Solicitudes.tsx'
import { Rentabilidad } from '../features/reportes/Rentabilidad.tsx'
import { Recetas } from '../features/recetas/Recetas.tsx'
import { Rendimiento } from '../features/reportes/Rendimiento.tsx'
import { LayoutAdmin } from './LayoutAdmin.tsx'
import { LayoutCaptura } from './LayoutCaptura.tsx'

function RutaAntiguaDeCliente() {
  const { id } = useParams()
  return <Navigate to={id ? `/pedidos/clientes/${id}` : '/pedidos'} replace />
}

export function App() {
  return (
    <Routes>
      {/* Portal público: fuera de ProveedorDatos para no cargar nada interno. */}
      <Route path="tienda" element={<Portal />} />
      <Route element={<ProveedorDatos><Outlet /></ProveedorDatos>}>
        <Route path="captura" element={<LayoutCaptura />}>
          <Route index element={<ElegirTrabajador />} />
          <Route path=":trabajadorId" element={<MiSemana />} />
          <Route path=":trabajadorId/nuevo" element={<NuevoRegistro />} />
        </Route>
        <Route element={<LayoutAdmin />}>
          <Route index element={<Inicio />} />
          <Route path="pagos" element={<PagoSemanal />} />
          <Route path="tarifas" element={<Tarifas />} />
          <Route path="lotes" element={<Lotes />} />
          <Route path="lotes/:id" element={<DetalleLote />} />
          <Route path="recetas" element={<Recetas />} />
          <Route path="pedidos" element={<CatalogoClientes key="venta" tipo="venta" />} />
          <Route path="pedidos/clientes/:id" element={<DetalleCliente tipo="venta" />} />
          <Route path="pedidos/:id" element={<DetallePedido tipo="venta" />} />
          <Route path="maquila" element={<CatalogoClientes key="maquila" tipo="maquila" />} />
          <Route path="maquila/clientes/:id" element={<DetalleCliente tipo="maquila" />} />
          <Route path="maquila/:id" element={<DetallePedido tipo="maquila" />} />
          {/* Enlaces guardados del antiguo historial por cliente. */}
          <Route path="clientes/:id?" element={<RutaAntiguaDeCliente />} />
          <Route path="rendimiento" element={<Rendimiento />} />
          <Route path="ganancias" element={<Rentabilidad />} />
          <Route path="solicitudes" element={<Solicitudes />} />
          <Route path="catalogo" element={<CatalogoEnLinea />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Route>
    </Routes>
  )
}
