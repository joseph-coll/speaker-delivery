import { useState } from 'react'
import './App.css'

type ActionType = {
  type: 'collect' | 'return' | 'collectTo' | 'returnTo'
  address?: string
}

type Order = {
  id: string
  name: string
  address: string
  actions: ActionType[]
  collection: string
}

function App() {
  const [isWaitingListOpen, setIsWaitingListOpen] = useState(false)
  const [isNewOrderOpen, setIsNewOrderOpen] = useState(false)
  const [isActionPopupOpen, setIsActionPopupOpen] = useState(false)
  const [pendingActionType, setPendingActionType] = useState<
    'collectTo' | 'returnTo' | null
  >(null)
  const [pendingAddress, setPendingAddress] = useState('')
  const [waitingList, setWaitingList] = useState<Order[]>([])
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null)
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null)
  const [editFormData, setEditFormData] = useState<Order | null>(null)
  const [isEditActionPopupOpen, setIsEditActionPopupOpen] = useState(false)
  const [editPendingActionType, setEditPendingActionType] = useState<
    'collectTo' | 'returnTo' | null
  >(null)
  const [editPendingAddress, setEditPendingAddress] = useState('')
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    actions: [] as ActionType[],
    collection: '',
  })

  const toggleOrderExpansion = (orderId: string) => {
    setExpandedOrderId((prev) => (prev === orderId ? null : orderId))
  }

  const actionOptions = [
    { key: 'collect', label: 'איסוף' },
    { key: 'return', label: 'החזרה' },
    { key: 'collectTo', label: 'איסוף ל' },
    { key: 'returnTo', label: 'החזרה ל' },
  ]

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleActionOptionClick = (key: string) => {
    if (key === 'collectTo' || key === 'returnTo') {
      setPendingActionType(key as 'collectTo' | 'returnTo')
      setPendingAddress('')
    } else {
      const newAction: ActionType = {
        type: key as 'collect' | 'return',
      }
      setFormData((prev) => ({
        ...prev,
        actions: [...prev.actions, newAction],
      }))
      setIsActionPopupOpen(false)
    }
  }

  const handleAddActionWithAddress = () => {
    if (!pendingAddress.trim()) {
      alert('נא להזין כתובת')
      return
    }
    if (pendingActionType) {
      const newAction: ActionType = {
        type: pendingActionType,
        address: pendingAddress,
      }
      setFormData((prev) => ({
        ...prev,
        actions: [...prev.actions, newAction],
      }))
      setPendingActionType(null)
      setPendingAddress('')
      setIsActionPopupOpen(false)
    }
  }

  const handleRemoveAction = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      actions: prev.actions.filter((_, i) => i !== index),
    }))
  }

  const getActionLabel = (action: ActionType): string => {
    const labels: Record<string, string> = {
      collect: 'איסוף',
      return: 'החזרה',
      collectTo: 'איסוף ל',
      returnTo: 'החזרה ל',
    }
    const label = labels[action.type] || action.type
    return action.address ? `${label} ${action.address}` : label
  }

  const handleAddOrder = () => {
    if (!formData.name || !formData.address || formData.actions.length === 0) {
      alert('נא למלא את כל השדות החובה')
      return
    }
    const newOrder: Order = {
      id: Date.now().toString(),
      name: formData.name,
      address: formData.address,
      actions: formData.actions,
      collection: formData.collection,
    }
    setWaitingList((prev) => [...prev, newOrder])
    // Reset form and close modal
    setFormData({ name: '', address: '', actions: [], collection: '' })
    setIsNewOrderOpen(false)
  }

  const handleEditOrder = (orderId: string) => {
    const order = waitingList.find((o) => o.id === orderId)
    if (order) {
      setEditFormData({ ...order })
      setEditingOrderId(orderId)
      setExpandedOrderId(null)
    }
  }

  const handleEditActionOptionClick = (key: string) => {
    if (key === 'collectTo' || key === 'returnTo') {
      setEditPendingActionType(key as 'collectTo' | 'returnTo')
      setEditPendingAddress('')
    } else {
      if (editFormData) {
        const newAction: ActionType = {
          type: key as 'collect' | 'return',
        }
        setEditFormData({
          ...editFormData,
          actions: [...editFormData.actions, newAction],
        })
        setIsEditActionPopupOpen(false)
      }
    }
  }

  const handleEditAddActionWithAddress = () => {
    if (!editPendingAddress.trim()) {
      alert('נא להזין כתובת')
      return
    }
    if (editPendingActionType && editFormData) {
      const newAction: ActionType = {
        type: editPendingActionType,
        address: editPendingAddress,
      }
      setEditFormData({
        ...editFormData,
        actions: [...editFormData.actions, newAction],
      })
      setEditPendingActionType(null)
      setEditPendingAddress('')
      setIsEditActionPopupOpen(false)
    }
  }

  const handleRemoveEditAction = (index: number) => {
    if (editFormData) {
      setEditFormData({
        ...editFormData,
        actions: editFormData.actions.filter((_, i) => i !== index),
      })
    }
  }

  const handleSaveEdit = () => {
    if (!editFormData || !editFormData.name || !editFormData.address || editFormData.actions.length === 0) {
      alert('נא למלא את כל השדות החובה')
      return
    }
    setWaitingList((prev) =>
      prev.map((order) => (order.id === editingOrderId ? editFormData : order))
    )
    setEditingOrderId(null)
    setEditFormData(null)
  }

  return (
    <div className="app">
      <div className="app__controls app__controls--left">
        <button
          className="btn btn--primary"
          onClick={() => setIsWaitingListOpen(!isWaitingListOpen)}
        >
          <span className="btn__icon">+</span>
          <span className="btn__label">waiting list</span>
        </button>
      </div>

      <div className="app__controls app__controls--right">
        <button className="btn btn--secondary">delivery 1</button>
        <button className="btn btn--secondary">delivery 2</button>
      </div>

      {isWaitingListOpen && (
        <>
          <div
            className="waiting-list-overlay"
            onClick={() => setIsWaitingListOpen(false)}
          />
          <div className="waiting-list-card">
            <div className="waiting-list-card__content">
            {waitingList.length === 0 ? (
              <div className="waiting-list-empty">אין הזמנות בהמתנה</div>
            ) : (
              waitingList.map((order) => {
                const isExpanded = expandedOrderId === order.id
                return (
                  <div
                    key={order.id}
                    className={`waiting-list-item ${
                      isExpanded ? 'waiting-list-item--expanded' : ''
                    }`}
                    onClick={() => toggleOrderExpansion(order.id)}
                  >
                    {!isExpanded && (
                      <div className="waiting-list-item__header">
                        <div className="waiting-list-item__right">
                          <div className="waiting-list-item__name">{order.name}</div>
                          <div className="waiting-list-item__address">
                            {order.address}
                          </div>
                        </div>
                        <div className="waiting-list-item__left">
                          <div className="waiting-list-item__toggle">
                            <span
                              className={`waiting-list-item__arrow ${
                                isExpanded ? 'waiting-list-item__arrow--up' : ''
                              }`}
                            >
                              ^
                            </span>
                            {order.collection && (
                              <span className="waiting-list-item__indicator" />
                            )}
                          </div>
                          <div className="waiting-list-item__actions-row">
                            {order.actions.map((action, idx) => (
                              <div key={idx} className="waiting-list-item__action-chip">
                                {getActionLabel(action)}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                    {isExpanded && (
                        <div className="waiting-list-item__details">
                        <div className="waiting-list-item__details-header">
                          <div className="waiting-list-item__toggle">
                            <span className="waiting-list-item__arrow waiting-list-item__arrow--up">
                              ^
                            </span>
                            {order.collection && (
                              <span className="waiting-list-item__indicator" />
                            )}
                          </div>
                        </div>
                        <div className="waiting-list-item__detail-line waiting-list-item__detail-line--name">
                          {order.name}
                        </div>
                        <div className="waiting-list-item__detail-line waiting-list-item__detail-line--address">
                          {order.address}
                        </div>
                        {order.collection && (
                          <>
                            <div className="waiting-list-item__divider waiting-list-item__divider--collection-top" />
                            <div className="waiting-list-item__detail-line waiting-list-item__detail-line--collection">
                              גביה: {order.collection}
                            </div>
                            <div className="waiting-list-item__divider waiting-list-item__divider--collection-bottom" />
                          </>
                        )}
                        {!order.collection && <div className="waiting-list-item__divider" />}
                        <div className="waiting-list-item__detail-actions-stacked">
                          {order.actions.map((action, idx) => (
                            <div key={idx} className="waiting-list-item__action-chip">
                              {getActionLabel(action)}
                            </div>
                          ))}
                        </div>
                        <div className="waiting-list-item__divider" />
                        <div className="waiting-list-item__actions-buttons">
                          <button
                            className="btn btn--secondary"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleEditOrder(order.id)
                            }}
                          >
                            עריכה
                          </button>
                          <button
                            className="btn btn--primary"
                            onClick={(e) => {
                              e.stopPropagation()
                              // TODO: Navigate functionality
                            }}
                          >
                            ניווט
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })
            )}
            </div>
            <div className="waiting-list-card__footer">
              <button
                className="btn btn--primary"
                onClick={() => setIsNewOrderOpen(true)}
              >
                <span className="btn__icon">+</span>
                <span className="btn__label">new order</span>
              </button>
            </div>
          </div>
        </>
      )}

      {isNewOrderOpen && (
        <>
          <div
            className="modal-overlay"
            onClick={() => setIsNewOrderOpen(false)}
          />
          <div className="new-order-card">
            <div className="new-order-card__content">
              <div className="form-field">
                <label className="form-field__label">
                  שם <span className="required">*</span>
                </label>
                <input
                  type="text"
                  className="form-field__input"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  required
                />
              </div>

              <div className="form-field">
                <label className="form-field__label">
                  תובת <span className="required">*</span>
                </label>
                <input
                  type="text"
                  className="form-field__input"
                  value={formData.address}
                  onChange={(e) =>
                    handleInputChange('address', e.target.value)
                  }
                  required
                />
              </div>

              <div className="form-field">
                <label className="form-field__label">
                  הוסף פעולה: <span className="required">*</span>
                </label>
                <div className="actions-container">
                  {formData.actions.map((action, index) => (
                    <div key={index} className="action-chip">
                      <span className="action-chip__text">
                        {getActionLabel(action)}
                      </span>
                      <button
                        className="action-chip__remove"
                        onClick={() => handleRemoveAction(index)}
                        type="button"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  <button
                    className="action-add-btn"
                    onClick={() => setIsActionPopupOpen(true)}
                    type="button"
                  >
                    <span className="action-add-btn__icon">+</span>
                  </button>
                </div>
              </div>

              <div className="form-field form-field--inline">
                <label className="form-field__label form-field__label--inline">גביה:</label>
                <input
                  type="number"
                  className="form-field__input form-field__input--numeric form-field__input--inline"
                  value={formData.collection}
                  onChange={(e) =>
                    handleInputChange('collection', e.target.value)
                  }
                  placeholder="0"
                />
              </div>
            </div>

            <div className="new-order-card__footer">
              <button className="btn btn--primary btn--wide" onClick={handleAddOrder}>
                הוסף
              </button>
            </div>
          </div>

          {isActionPopupOpen && !pendingActionType && (
            <>
              <div
                className="modal-overlay modal-overlay--secondary"
                onClick={() => setIsActionPopupOpen(false)}
              />
              <div className="action-popup">
                <div className="action-popup__title">בחר פעולה</div>
                <div className="action-popup__options">
                  {actionOptions.map((option) => (
                    <button
                      key={option.key}
                      className="action-popup__option"
                      onClick={() => handleActionOptionClick(option.key)}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {pendingActionType && (
            <>
              <div
                className="modal-overlay modal-overlay--secondary"
                onClick={() => {
                  setPendingActionType(null)
                  setPendingAddress('')
                  setIsActionPopupOpen(false)
                }}
              />
              <div className="action-popup">
                <div className="action-popup__title">
                  {pendingActionType === 'collectTo' ? 'איסוף ל' : 'החזרה ל'}
                </div>
                <div className="action-popup__address-input">
                  <input
                    type="text"
                    className="form-field__input"
                    value={pendingAddress}
                    onChange={(e) => setPendingAddress(e.target.value)}
                    placeholder="הזן כתובת"
                    autoFocus
                  />
                </div>
                <div className="action-popup__actions">
                  <button
                    className="btn btn--primary"
                    onClick={handleAddActionWithAddress}
                  >
                    הוסף
                  </button>
                  <button
                    className="btn btn--secondary"
                    onClick={() => {
                      setPendingActionType(null)
                      setPendingAddress('')
                      setIsActionPopupOpen(false)
                    }}
                  >
                    ביטול
                  </button>
                </div>
              </div>
            </>
          )}
        </>
      )}

      {editingOrderId && editFormData && (
        <>
          <div
            className="modal-overlay"
            onClick={() => {
              setEditingOrderId(null)
              setEditFormData(null)
            }}
          />
          <div className="new-order-card">
            <div className="new-order-card__content">
              <div className="form-field">
                <label className="form-field__label">שם</label>
                <input
                  type="text"
                  className="form-field__input"
                  value={editFormData.name}
                  readOnly
                />
              </div>

              <div className="form-field">
                <label className="form-field__label">
                  תובת <span className="required">*</span>
                </label>
                <input
                  type="text"
                  className="form-field__input"
                  value={editFormData.address}
                  onChange={(e) =>
                    setEditFormData({ ...editFormData, address: e.target.value })
                  }
                  required
                />
              </div>

              <div className="form-field">
                <label className="form-field__label">
                  הוסף פעולה: <span className="required">*</span>
                </label>
                <div className="actions-container">
                  {editFormData.actions.map((action, index) => (
                    <div key={index} className="action-chip">
                      <span className="action-chip__text">
                        {getActionLabel(action)}
                      </span>
                      <button
                        className="action-chip__remove"
                        onClick={() => handleRemoveEditAction(index)}
                        type="button"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  <button
                    className="action-add-btn"
                    onClick={() => setIsEditActionPopupOpen(true)}
                    type="button"
                  >
                    <span className="action-add-btn__icon">+</span>
                  </button>
                </div>
              </div>

              {editFormData.collection && (
                <div className="form-field form-field--inline">
                  <label className="form-field__label form-field__label--inline">
                    גביה:
                  </label>
                  <input
                    type="number"
                    className="form-field__input form-field__input--numeric form-field__input--inline"
                    value={editFormData.collection}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        collection: e.target.value,
                      })
                    }
                    placeholder="0"
                  />
                </div>
              )}
            </div>

            <div className="new-order-card__footer">
              <button
                className="btn btn--primary btn--wide"
                onClick={handleSaveEdit}
              >
                שמור
              </button>
            </div>
          </div>

          {isEditActionPopupOpen && !editPendingActionType && (
            <>
              <div
                className="modal-overlay modal-overlay--secondary"
                onClick={() => setIsEditActionPopupOpen(false)}
              />
              <div className="action-popup">
                <div className="action-popup__title">בחר פעולה</div>
                <div className="action-popup__options">
                  {actionOptions.map((option) => (
                    <button
                      key={option.key}
                      className="action-popup__option"
                      onClick={() => handleEditActionOptionClick(option.key)}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {editPendingActionType && (
            <>
              <div
                className="modal-overlay modal-overlay--secondary"
                onClick={() => {
                  setEditPendingActionType(null)
                  setEditPendingAddress('')
                  setIsEditActionPopupOpen(false)
                }}
              />
              <div className="action-popup">
                <div className="action-popup__title">
                  {editPendingActionType === 'collectTo' ? 'איסוף ל' : 'החזרה ל'}
                </div>
                <div className="action-popup__address-input">
                  <input
                    type="text"
                    className="form-field__input"
                    value={editPendingAddress}
                    onChange={(e) => setEditPendingAddress(e.target.value)}
                    placeholder="הזן כתובת"
                    autoFocus
                  />
                </div>
                <div className="action-popup__actions">
                  <button
                    className="btn btn--primary"
                    onClick={handleEditAddActionWithAddress}
                  >
                    הוסף
                  </button>
                  <button
                    className="btn btn--secondary"
                    onClick={() => {
                      setEditPendingActionType(null)
                      setEditPendingAddress('')
                      setIsEditActionPopupOpen(false)
                    }}
                  >
                    ביטול
                  </button>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}

export default App
