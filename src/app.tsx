import React, { useReducer, useEffect } from 'react'
import { appReducer, initialState } from './ui/state/AppState'
import { PantallaInicio } from './ui/screens/PantallaInicio'
import { PantallaRutina } from './ui/screens/PantallaRutina'
import { PantallaDetalle } from './ui/screens/PantallaDetalle'
import { PantallaGuia } from './ui/screens/PantallaGuia'
import { PantallabitÁcora } from './ui/screens/PantallabitÁcora'
import { validarPrograma } from '@config/esquema'
import { reducirEventos } from './core/eventos'
import { IdbRepo } from './adapters/idb/IdbRepo'
import yaml from 'js-yaml'
import './index.css'

export const App: React.FC = () => {
  const [state, dispatch] = useReducer(appReducer, initialState)

  useEffect(() => {
    const init = async () => {
      try {
        console.log('[App] Iniciando...')
        // Cargar programa desde public
        console.log('[App] Cargando programa.yaml...')
        const yamlUrl = '/programa.yaml'
        const response = await fetch(yamlUrl)
        console.log('[App] Fetch completado, status:', response.status)
        const yamlText = await response.text()
        console.log('[App] YAML text obtenido, primeras 200 chars:', yamlText.substring(0, 200))
        const data = yaml.load(yamlText)
        console.log('[App] YAML parseado, tipo:', typeof data, 'keys:', Object.keys(data || {}))

        const validacion = validarPrograma(data)
        console.log('[App] Validación resultado:', validacion)
        if (!validacion.exito) {
          throw new Error(`Programa inválido: ${validacion.errores?.join(', ') || 'error desconocido'}`)
        }
        console.log('[App] Programa válido, ejercicios:', validacion.datos?.ejercicios?.length)

        dispatch({
          type: 'SET_PROGRAMA',
          payload: validacion.datos!,
        })

        // Cargar eventos desde IndexedDB
        console.log('[App] Creando IdbRepo...')
        const repo = new IdbRepo()

        // Solicitar persistencia
        console.log('[App] Solicitando persistencia...')
        const persistido = await repo.solicitarPersistencia()
        console.log('[App] Persistencia resultado:', persistido)
        dispatch({ type: 'SET_PERSISTIDO', payload: persistido })

        // Leer eventos
        console.log('[App] Leyendo eventos...')
        const eventos = await repo.leerTodo()
        console.log('[App] Eventos leídos:', eventos.length)
        const estado = reducirEventos(eventos)
        console.log('[App] Estado derivado calculado')

        dispatch({ type: 'SET_ESTADO', payload: estado })
        dispatch({ type: 'SET_CARGANDO', payload: false })
        console.log('[App] Inicialización completada')
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        console.error('[App] Error fatal:', message, error)
        dispatch({
          type: 'SET_ERROR',
          payload: `Error al cargar: ${message}`,
        })
        dispatch({ type: 'SET_CARGANDO', payload: false })
      }
    }

    init()
  }, [])

  if (state.cargando) {
    return <div style={{ padding: '2rem', textAlign: 'center' }}>Cargando...</div>
  }

  if (state.error) {
    return (
      <div style={{ padding: '2rem', color: 'red' }}>
        <h2>Error</h2>
        <p>{state.error}</p>
      </div>
    )
  }

  return (
    <div>
      {state.pantallaActual === 'inicio' && (
        <PantallaInicio state={state} dispatch={dispatch} />
      )}
      {state.pantallaActual === 'rutina' && (
        <PantallaRutina state={state} dispatch={dispatch} />
      )}
      {state.pantallaActual === 'detalle' && (
        <PantallaDetalle state={state} dispatch={dispatch} />
      )}
      {state.pantallaActual === 'guia' && (
        <PantallaGuia state={state} dispatch={dispatch} />
      )}
      {state.pantallaActual === 'bitacora' && (
        <PantallabitÁcora state={state} dispatch={dispatch} />
      )}
    </div>
  )
}
