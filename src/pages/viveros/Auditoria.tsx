import { useState, useEffect } from 'react';
import { Activity, Search, Filter, Calendar, Shield } from 'lucide-react';
import { viveroService, type AuditoriaLog } from '../../lib/api/viveroService';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';

export default function Auditoria() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<AuditoriaLog[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [filterModulo, setFilterModulo] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await viveroService.getAuditoria();
      setLogs(data);
    } catch (error) {
      toast.error('Error al cargar historial');
    } finally {
      setLoading(false);
    }
  };

  if (!user?.rol?.toLowerCase().includes('admin')) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <div className="w-20 h-20 bg-red-50 rounded-2xl flex items-center justify-center mb-5">
          <Shield className="w-10 h-10 text-red-300" />
        </div>
        <h2 className="text-xl font-bold text-slate-800">Acceso Restringido</h2>
        <p className="text-slate-500 mt-2 max-w-md text-sm">No tienes privilegios de Administrador para ver el historial de auditoría.</p>
      </div>
    );
  }

  const filteredLogs = logs.filter(log => {
    const matchesSearch = log.usuario?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          log.detalle?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesModulo = filterModulo ? log.modulo === filterModulo : true;
    return matchesSearch && matchesModulo;
  });

  const getActionColor = (accion: string) => {
    switch(accion?.toUpperCase()) {
      case 'CREAR': return 'bg-emerald-50 text-emerald-600 border-emerald-200';
      case 'ACTUALIZAR':
      case 'EDITAR': return 'bg-blue-50 text-blue-600 border-blue-200';
      case 'ELIMINAR': return 'bg-red-50 text-red-600 border-red-200';
      default: return 'bg-slate-50 text-slate-600 border-slate-200';
    }
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return 'Fecha desconocida';
    try {
      const d = new Date(dateStr);
      return new Intl.DateTimeFormat('es-CL', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit', second: '2-digit'
      }).format(d);
    } catch {
      return dateStr;
    }
  };

  const modulosUnicos = Array.from(new Set(logs.map(l => l.modulo).filter(Boolean)));

  return (
    <div className="space-y-6 pb-20">
      <div className="page-header flex-col sm:flex-row">
        <div>
          <h1 className="page-header-title">
            <span className="icon-badge icon-badge-slate"><Activity className="w-5 h-5" /></span>
            Historial de Actividad
          </h1>
          <p className="page-header-sub">Registro auditable de todas las modificaciones en el sistema.</p>
        </div>

        <div className="flex gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar usuario o detalle..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-sm"
            />
          </div>
          <div className="relative">
            <Filter className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <select
              value={filterModulo}
              onChange={e => setFilterModulo(e.target.value)}
              className="pl-9 pr-8 py-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-sm"
            >
              <option value="">Todos los módulos</option>
              {modulosUnicos.map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="table-container">
          <div className="p-4 space-y-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="skeleton h-14 w-full" style={{ animationDelay: `${i * 0.08}s` }} />
            ))}
          </div>
        </div>
      ) : (
        <div className="table-container">
          <div className="table-scroll">
            <table className="table-premium">
              <thead>
                <tr className="bg-slate-50 border-b border-border">
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Fecha / Hora</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Usuario</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Acción</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Módulo</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Detalle del Registro</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredLogs.map((log, i) => (
                  <tr key={log.id || i} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-4 whitespace-nowrap">
                      <div className="flex items-center gap-2 text-slate-600">
                        <Calendar className="w-4 h-4 text-slate-400" />
                        <span className="text-sm font-medium">{formatDate(log.fecha)}</span>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="font-bold text-slate-900">{log.usuario || 'Sistema'}</span>
                    </td>
                    <td className="p-4">
                      <span className={`inline-block px-2.5 py-1 rounded text-[10px] font-black tracking-widest uppercase border ${getActionColor(log.accion)}`}>
                        {log.accion}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className="text-sm font-bold text-slate-700 bg-slate-100 px-2 py-1 rounded">
                        {log.modulo}
                      </span>
                    </td>
                    <td className="p-4">
                      <p className="text-sm text-slate-600 font-mono bg-slate-50 p-2 rounded border border-slate-100">
                        {log.detalle}
                      </p>
                    </td>
                  </tr>
                ))}
                {filteredLogs.length === 0 && (
                  <tr>
                    <td colSpan={5}>
                      <div className="empty-state">
                        <div className="empty-state-icon"><Activity className="w-6 h-6" /></div>
                        <p className="empty-state-title">Sin registros encontrados</p>
                        <p className="empty-state-desc">No coincide ningún registro con los filtros aplicados.</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
