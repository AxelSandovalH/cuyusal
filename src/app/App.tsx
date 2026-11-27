import { Navigate, Route, Routes } from 'react-router'
import { ProveedorDatos } from '../data/DatosContext.tsx'
import { ElegirTrabajador } from '../features/captura/ElegirTrabajador.tsx'
import { MiSemana } from '../features/captura/MiSemana.tsx'
import { NuevoRegistro } from '../features/captura/NuevoRegistro.tsx'
import { Inicio } from '../features/inicio/Inicio.tsx'
import { DetalleLote } from '../features/lotes/DetalleLote.tsx'
import { Lotes } from '../features/lotes/Lotes.tsx'
import { PagoSemanal } from '../features/pagos/PagoSemanal.tsx'
import { Tarifas } from '../features/pagos/Tarifas.tsx'
import { DetallePedido } from '../features/pedidos/DetallePedido.tsx'
import { Pedidos } from '../features/pedidos/Pedidos.tsx'
import { Rentabilidad } from '../features/reportes/Rentabilidad.tsx'
import { Recetas } from '../features/recetas/Recetas.tsx'
import { HistorialClientes } from '../features/reportes/HistorialClientes.tsx'
import { Rendimiento } from '../features/reportes/Rendimiento.tsx'
import { LayoutAdmin } from './LayoutAdmin.tsx'
import { LayoutCaptura } from './LayoutCaptura.tsx'

export function App() {
  return (
    <ProveedorDatos>
      <Routes>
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
          <Route path="pedidos" element={<Pedidos />} />
          <Route path="pedidos/:id" element={<DetallePedido />} />
          <Route path="clientes/:id?" element={<HistorialClientes />} />
          <Route path="rendimiento" element={<Rendimiento />} />
          <Route path="ganancias" element={<Rentabilidad />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </ProveedorDatos>
  )
}
