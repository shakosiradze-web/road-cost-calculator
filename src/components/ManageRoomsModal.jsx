import { useState, useEffect } from 'react'

export default function ManageRoomsModal({ rooms, onClose, onSave }) {
  const [edits, setEdits] = useState({})

  useEffect(() => {
    const map = {}
    rooms.forEach((r) => {
      map[r.id] = r.displayName || r.name || `ნომერი ${r.number}`
    })
    setEdits(map)
  }, [rooms])

  const handleNameChange = (roomId, value) => {
    setEdits((prev) => ({ ...prev, [roomId]: value || '' }))
  }

  const handleSave = () => {
    const updated = rooms.map((r) => {
      const displayName = (edits[r.id] || r.displayName || r.name || `ნომერი ${r.number}`).trim() || `ნომერი ${r.number}`
      return {
        ...r,
        displayName,
        name: displayName,
      }
    })
    onSave(updated)
    onClose()
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-manage-rooms" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>ნომრების მართვა</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          <p className="manage-rooms-hint">შეცვალეთ ნომრების სახელები. roomId უცვლელი რჩება. სახელები ინახება localStorage-ში.</p>
          <div className="manage-rooms-list">
            {rooms.map((r) => (
              <div key={r.id} className="manage-room-row">
                <span className="room-id-label" title={`roomId: ${r.id}`}>#{r.number}</span>
                <input
                  type="text"
                  value={edits[r.id] ?? r.displayName ?? r.name ?? ''}
                  onChange={(e) => handleNameChange(r.id, e.target.value)}
                  placeholder={`ნომერი ${r.number}`}
                />
              </div>
            ))}
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>გაუქმება</button>
          <button className="btn btn-primary" onClick={handleSave}>შენახვა</button>
        </div>
      </div>
    </div>
  )
}
