import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import './App.css'

type ActionType = {
  type: 'collect' | 'return' | 'collectTo' | 'returnTo'
  address?: string
}

type Order = {
  id: string
  name: string
  address: string
  phoneNumbers: string[]
  actions: ActionType[]
  collection: string
  status: 'waiting' | 'in_order' | 'done'
}

function App() {
  const [isWaitingListOpen, setIsWaitingListOpen] = useState(false)
  const [activeDeliveryView, setActiveDeliveryView] = useState<
    'jerusalem' | 'abroad' | null
  >(null)
  const [isNewOrderOpen, setIsNewOrderOpen] = useState(false)
  const [isActionPopupOpen, setIsActionPopupOpen] = useState(false)
  const [pendingActionType, setPendingActionType] = useState<
    'collectTo' | 'returnTo' | null
  >(null)
  const [pendingAddress, setPendingAddress] = useState('')
  const seedOrders = () => {
    const mk = (
      id: string,
      name: string,
      address: string,
      status: Order['status'],
      actions: ActionType[],
      collection = '',
      phoneNumbers: string[] = []
    ): Order => ({
      id,
      name,
      address,
      phoneNumbers,
      status,
      actions,
      collection,
    })

    const sample: Order[] = [
      mk('w1', 'הזמנה 1', 'יפו 10, ירושלים', 'waiting', [{ type: 'collect' }]),
      mk('w2', 'הזמנה 2', 'דיזנגוף 99, תל אביב', 'waiting', [{ type: 'return' }]),
      mk('w3', 'הזמנה 3', 'הרצל 12, חיפה', 'waiting', [{ type: 'collectTo', address: 'מחסן מרכז' }], '120'),
      mk('w4', 'הזמנה 4', 'שדרות רוטשילד 1, תל אביב', 'waiting', [{ type: 'returnTo', address: 'סניף ראשי' }]),
      mk('j1', 'הזמנה 5', 'אגריפס 45, ירושלים', 'in_order', [{ type: 'collect' }]),
      mk('j2', 'הזמנה 6', 'קינג ג׳ורג׳ 3, ירושלים', 'done', [{ type: 'return' }], '80'),
      mk('j3', 'הזמנה 7', 'גבעת שאול 8, ירושלים', 'in_order', [{ type: 'collectTo', address: 'מרלו״ג' }]),
      mk('a1', 'הזמנה 8', '5th Ave, New York', 'in_order', [{ type: 'collect' }]),
      mk('a2', 'הזמנה 9', 'Oxford St, London', 'done', [{ type: 'returnTo', address: 'Warehouse' }]),
      mk('a3', 'הזמנה 10', 'Champs-Élysées, Paris', 'in_order', [{ type: 'return' }], '50'),
    ]

    return {
      waiting: sample.filter((o) => o.status === 'waiting'),
      jerusalem: sample.filter((o) => ['j1', 'j2', 'j3'].includes(o.id)),
      abroad: sample.filter((o) => ['a1', 'a2', 'a3'].includes(o.id)),
    }
  }

  const seeded = seedOrders()
  const [waitingList, setWaitingList] = useState<Order[]>(seeded.waiting)
  const [jerusalemDeliveries, setJerusalemDeliveries] = useState<Order[]>(
    seeded.jerusalem
  )
  const [abroadDeliveries, setAbroadDeliveries] = useState<Order[]>(
    seeded.abroad
  )
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null)
  const [slidDeliveryOrder, setSlidDeliveryOrder] = useState<{
    id: string
    direction: 'left' | 'right'
  } | null>(null)
  const [dragReorder, setDragReorder] = useState<{
    delivery: 'jerusalem' | 'abroad'
    orderId: string
    offsetX: number
    offsetY: number
    contentLeft: number
    contentTop: number
    scrollLeft: number
    scrollTop: number
    width: number
    height: number
    pointerX: number
    pointerY: number
  } | null>(null)
  const deliveryListContentRef = useRef<HTMLDivElement | null>(null)
  const deliveryListStackRef = useRef<HTMLDivElement | null>(null)
  const dragLastInsertionIndexRef = useRef<number | null>(null)
  const dragReorderStateRef = useRef<typeof dragReorder>(null)
  const holdTimerRef = useRef<number | null>(null)
  const holdDragStartedRef = useRef(false)
  const pointerThirdRef = useRef<'left' | 'middle' | 'right' | null>(null)
  const [deliveryInitialShiftPx, setDeliveryInitialShiftPx] = useState(0)
  const deliveryUserInteractingRef = useRef(false)
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null)
  const [editFormData, setEditFormData] = useState<Order | null>(null)
  const [isEditActionPopupOpen, setIsEditActionPopupOpen] = useState(false)
  const [editPendingActionType, setEditPendingActionType] = useState<
    'collectTo' | 'returnTo' | null
  >(null)
  const [editPendingAddress, setEditPendingAddress] = useState('')
  const [isAssignPopupOpen, setIsAssignPopupOpen] = useState(false)
  const [assignOrderId, setAssignOrderId] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    actions: [] as ActionType[],
    collection: '',
    phoneNumbers: [] as string[],
  })

  const [phoneInput, setPhoneInput] = useState('')
  const [phoneCallPopup, setPhoneCallPopup] = useState<{
    phone: string
  } | null>(null)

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

  const normalizePhoneNumber = (raw: string) => raw.trim().replace(/\s+/g, '')

  const handleAddPhoneNumber = () => {
    const normalized = normalizePhoneNumber(phoneInput)
    if (!normalized) return

    setFormData((prev) => {
      if (prev.phoneNumbers.includes(normalized)) return prev
      return { ...prev, phoneNumbers: [...prev.phoneNumbers, normalized] }
    })
    setPhoneInput('')
  }

  const handleRemovePhoneNumber = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      phoneNumbers: prev.phoneNumbers.filter((_, i) => i !== index),
    }))
  }

  const openPhoneCallPopup = (phone: string) => {
    setPhoneCallPopup({ phone })
  }

  const callPhone = () => {
    if (!phoneCallPopup) return
    // Use tel: scheme so mobile browsers open the dialer.
    window.location.href = `tel:${phoneCallPopup.phone}`
    setPhoneCallPopup(null)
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

  const focusNextOnEnter = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (e.key !== 'Enter') return
    e.preventDefault()
    const root = (e.currentTarget as HTMLElement).closest(
      '.new-order-card, .action-popup'
    )
    if (!root) return
    const focusables = Array.from(
      root.querySelectorAll<HTMLElement>(
        'input, textarea, select, button, [tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => !el.hasAttribute('disabled') && el.tabIndex !== -1)

    const current = e.currentTarget as HTMLElement
    const idx = focusables.indexOf(current)
    const next = focusables[idx + 1] ?? focusables[0]
    next?.focus()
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
      phoneNumbers: formData.phoneNumbers,
      actions: formData.actions,
      collection: formData.collection,
      status: 'waiting',
    }
    setWaitingList((prev) => [...prev, newOrder])
    // Reset form and close modal
    setFormData({
      name: '',
      address: '',
      actions: [],
      collection: '',
      phoneNumbers: [],
    })
    setPhoneInput('')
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

  const extractOrderNumberFromName = (name: string): number => {
    const match = name.match(/(\d+)/)
    if (!match) return Number.NaN
    return Number.parseInt(match[1], 10)
  }

  const insertDoneOrderByNameNumber = (
    doneOrders: Order[],
    orderToInsert: Order
  ): Order[] => {
    const newNum = extractOrderNumberFromName(orderToInsert.name)
    if (Number.isNaN(newNum)) return [...doneOrders, orderToInsert]

    // Find "next higher" by numeric value using a sorted copy,
    // then insert it before that element in the current done order.
    const doneSortedByNum = [...doneOrders].sort((a, b) => {
      const na = extractOrderNumberFromName(a.name)
      const nb = extractOrderNumberFromName(b.name)
      const aVal = Number.isNaN(na) ? Number.POSITIVE_INFINITY : na
      const bVal = Number.isNaN(nb) ? Number.POSITIVE_INFINITY : nb
      return aVal - bVal
    })

    const nextHigher = doneSortedByNum.find((o) => {
      const n = extractOrderNumberFromName(o.name)
      return !Number.isNaN(n) && n > newNum
    })

    if (!nextHigher) return [...doneOrders, orderToInsert]

    const anchorIndex = doneOrders.findIndex((o) => o.id === nextHigher.id)
    if (anchorIndex === -1) return [...doneOrders, orderToInsert]

    return [
      ...doneOrders.slice(0, anchorIndex),
      orderToInsert,
      ...doneOrders.slice(anchorIndex),
    ]
  }

  const insertInOrderByNameNumber = (
    inOrders: Order[],
    orderToInsert: Order
  ): Order[] => {
    const newNum = extractOrderNumberFromName(orderToInsert.name)
    if (Number.isNaN(newNum)) return [...inOrders, orderToInsert]

    const inSortedByNum = [...inOrders].sort((a, b) => {
      const na = extractOrderNumberFromName(a.name)
      const nb = extractOrderNumberFromName(b.name)
      const aVal = Number.isNaN(na) ? Number.POSITIVE_INFINITY : na
      const bVal = Number.isNaN(nb) ? Number.POSITIVE_INFINITY : nb
      return aVal - bVal
    })

    const nextHigher = inSortedByNum.find((o) => {
      const n = extractOrderNumberFromName(o.name)
      return !Number.isNaN(n) && n > newNum
    })

    if (!nextHigher) return [...inOrders, orderToInsert]

    const anchorIndex = inOrders.findIndex((o) => o.id === nextHigher.id)
    if (anchorIndex === -1) return [...inOrders, orderToInsert]

    return [
      ...inOrders.slice(0, anchorIndex),
      orderToInsert,
      ...inOrders.slice(anchorIndex),
    ]
  }

  const handleOpenAssignPopup = (orderId: string) => {
    setAssignOrderId(orderId)
    setIsAssignPopupOpen(true)
  }

  const handleAssignOrderToDelivery = (delivery: 'jerusalem' | 'abroad') => {
    if (!assignOrderId) return

    const orderToAssign = waitingList.find((order) => order.id === assignOrderId)
    if (!orderToAssign) return

    const assigned: Order = { ...orderToAssign, status: 'in_order' }
    setWaitingList((prev) => prev.filter((order) => order.id !== assignOrderId))

    if (delivery === 'jerusalem') {
      setJerusalemDeliveries((prev) => {
        if (prev.some((o) => o.id === assigned.id)) return prev
        const done = prev.filter((o) => o.status === 'done')
        const inOrder = prev.filter((o) => o.status === 'in_order')
        const nextInOrder = insertInOrderByNameNumber(inOrder, assigned)
        return [...done, ...nextInOrder]
      })
      setAbroadDeliveries((prev) => prev.filter((o) => o.id !== assigned.id))
    } else {
      setAbroadDeliveries((prev) => {
        if (prev.some((o) => o.id === assigned.id)) return prev
        const done = prev.filter((o) => o.status === 'done')
        const inOrder = prev.filter((o) => o.status === 'in_order')
        const nextInOrder = insertInOrderByNameNumber(inOrder, assigned)
        return [...done, ...nextInOrder]
      })
      setJerusalemDeliveries((prev) => prev.filter((o) => o.id !== assigned.id))
    }

    setExpandedOrderId(null)
    setAssignOrderId(null)
    setIsAssignPopupOpen(false)
  }

  const handleToggleSlideDeliveryOrder = (
    orderId: string,
    direction: 'left' | 'right'
  ) => {
    setSlidDeliveryOrder((prev) => {
      if (!prev) return { id: orderId, direction }
      if (prev.id !== orderId) return { id: orderId, direction }
      return prev.direction === direction ? null : { id: orderId, direction }
    })
  }

  const handleMarkDelivered = (
    orderId: string,
    delivery: 'jerusalem' | 'abroad'
  ) => {
    const setDelivery =
      delivery === 'jerusalem' ? setJerusalemDeliveries : setAbroadDeliveries

    setDelivery((prev) => {
      const order = prev.find((o) => o.id === orderId)
      if (!order) return prev
      if (order.status === 'done') return prev

      const updated: Order = { ...order, status: 'done' }
      const yellow = prev.filter(
        (o) => o.status === 'in_order' && o.id !== orderId
      )
      const done = prev.filter((o) => o.status === 'done' && o.id !== orderId)

      const doneInserted = insertDoneOrderByNameNumber(done, updated)
      return [...doneInserted, ...yellow]
    })

    if (slidDeliveryOrder?.id === orderId) {
      setSlidDeliveryOrder(null)
    }
    if (expandedOrderId === orderId) {
      setExpandedOrderId(null)
    }
  }

  const moveInOrderByInsertionIndex = (
    delivery: 'jerusalem' | 'abroad',
    fromId: string,
    insertionIndex: number
  ) => {
    const setDelivery =
      delivery === 'jerusalem' ? setJerusalemDeliveries : setAbroadDeliveries

    setDelivery((prev) => {
      const done = prev.filter((o) => o.status === 'done')
      const yellow = prev.filter((o) => o.status === 'in_order')

      const fromIndex = yellow.findIndex((o) => o.id === fromId)
      if (fromIndex === -1) return prev

      // If we're inserting back to the same place, avoid changing state.
      if (insertionIndex === fromIndex || insertionIndex === fromIndex + 1) {
        return prev
      }

      const nextYellow = [...yellow]
      const [moved] = nextYellow.splice(fromIndex, 1)

      // If we remove the element before the insertion point, the insertion point shifts left by 1.
      const adjusted =
        fromIndex < insertionIndex ? insertionIndex - 1 : insertionIndex

      const clamped = Math.max(0, Math.min(adjusted, nextYellow.length))
      nextYellow.splice(clamped, 0, moved)

      return [...done, ...nextYellow]
    })
  }

  useEffect(() => {
    dragReorderStateRef.current = dragReorder
  }, [dragReorder])

  useEffect(() => {
    if (!dragReorder) return
    const currentDelivery = dragReorder.delivery
    const currentOrderId = dragReorder.orderId

    const onMove = (ev: PointerEvent) => {
      const container = deliveryListContentRef.current
      if (!container) return

      setDragReorder((prev) =>
        prev
          ? {
              ...prev,
              pointerX: ev.clientX,
              pointerY: ev.clientY,
              scrollLeft: container.scrollLeft,
              scrollTop: container.scrollTop,
            }
          : prev
      )

      const draggableCards = Array.from(
        container.querySelectorAll<HTMLElement>('[data-draggable="true"]')
      )
      if (draggableCards.length === 0) return

      // Find insertion index based on pointer position.
      const pointerY = ev.clientY
      let insertionIndex = draggableCards.length
      for (let i = 0; i < draggableCards.length; i++) {
        const r = draggableCards[i].getBoundingClientRect()
        if (pointerY < r.top + r.height / 2) {
          insertionIndex = i
          break
        }
      }

      if (dragLastInsertionIndexRef.current === insertionIndex) return
      dragLastInsertionIndexRef.current = insertionIndex

      moveInOrderByInsertionIndex(
        currentDelivery,
        currentOrderId,
        insertionIndex
      )
    }

    const onUp = (ev: PointerEvent) => {
      // If pointermove didn't trigger enough, we still reorder on release.
      const container = deliveryListContentRef.current
      if (container) {
        const draggableCards = Array.from(
          container.querySelectorAll<HTMLElement>('[data-draggable="true"]')
        )

        if (draggableCards.length > 0) {
          const pointerY = ev.clientY
          let insertionIndex = draggableCards.length
          for (let i = 0; i < draggableCards.length; i++) {
            const r = draggableCards[i].getBoundingClientRect()
            if (pointerY < r.top + r.height / 2) {
              insertionIndex = i
              break
            }
          }

          moveInOrderByInsertionIndex(
            currentDelivery,
            currentOrderId,
            insertionIndex
          )
        }
      }

      dragLastInsertionIndexRef.current = null
      setDragReorder(null)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    // Intentionally depend only on orderId to avoid re-binding during pointer updates.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragReorder?.orderId, dragReorder?.delivery])

  useEffect(() => {
    if (!activeDeliveryView) return
    const container = deliveryListContentRef.current
    if (!container) return

    const scrollToFirstYellow = () => {
      const list = deliveryListContentRef.current
      if (!list) return

      if (deliveryUserInteractingRef.current) return

      const firstYellow = list.querySelector<HTMLElement>(
        '[data-delivery-status="in_order"]'
      )

      if (!firstYellow) {
        list.scrollTop = 0
        setDeliveryInitialShiftPx(0)
        return
      }

      // Reset before applying a new scroll position.
      list.scrollTop = 0
      setDeliveryInitialShiftPx(0)

      const targetScrollTop =
        firstYellow.getBoundingClientRect().top -
        list.getBoundingClientRect().top +
        list.scrollTop
      list.scrollTop = Math.max(0, targetScrollTop)
    }

    // Run after a couple frames to ensure layout/paint is complete.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => scrollToFirstYellow())
    })

    // Extra small delay as a fallback for slower HMR/layout.
    const t = window.setTimeout(scrollToFirstYellow, 60)
    return () => window.clearTimeout(t)
  }, [activeDeliveryView])

  useEffect(() => {
    // Prevent the "auto scroll" effect from being blocked by an earlier drag hold.
    deliveryUserInteractingRef.current = false
  }, [activeDeliveryView])

  const handleCancelDeliveryOrder = (
    orderId: string,
    delivery: 'jerusalem' | 'abroad'
  ) => {
    const currentList =
      delivery === 'jerusalem' ? jerusalemDeliveries : abroadDeliveries
    const orderToCancel = currentList.find((o) => o.id === orderId)
    if (!orderToCancel) return

    const waitingAgain: Order = { ...orderToCancel, status: 'waiting' }

    if (delivery === 'jerusalem') {
      setJerusalemDeliveries((prev) => prev.filter((o) => o.id !== orderId))
    } else {
      setAbroadDeliveries((prev) => prev.filter((o) => o.id !== orderId))
    }

    setWaitingList((prev) =>
      prev.some((o) => o.id === waitingAgain.id) ? prev : [...prev, waitingAgain]
    )

    if (slidDeliveryOrder?.id === orderId) {
      setSlidDeliveryOrder(null)
    }
    if (expandedOrderId === orderId) {
      setExpandedOrderId(null)
    }
  }

  const getStatusClass = (status: Order['status']) => {
    if (status === 'waiting') return 'order--waiting'
    if (status === 'in_order') return 'order--in-order'
    return 'order--done'
  }

  const activeDeliveryOrders =
    activeDeliveryView === 'jerusalem'
      ? jerusalemDeliveries
      : activeDeliveryView === 'abroad'
        ? abroadDeliveries
        : []

  const activeDeliveryUniqueOrders = activeDeliveryOrders.filter(
    (order, index, arr) => arr.findIndex((o) => o.id === order.id) === index
  )

  // Always render in this order: green (done) then yellow (in progress).
  const activeDeliveryOrderedOrders = [
    ...activeDeliveryUniqueOrders.filter((o) => o.status === 'done'),
    ...activeDeliveryUniqueOrders.filter((o) => o.status === 'in_order'),
  ]

  const draggedOrder =
    dragReorder &&
    (dragReorder.delivery === 'jerusalem'
      ? jerusalemDeliveries
      : abroadDeliveries).find((o) => o.id === dragReorder.orderId)

  return (
    <div className="app">
      <div className="app__controls app__controls--left">
        <button
          className="btn btn--primary"
          onClick={() => setIsWaitingListOpen(!isWaitingListOpen)}
        >
          <span className="btn__icon">+</span>
          <span className="btn__label">משלוחים</span>
        </button>
      </div>

      <div className="app__controls app__controls--right">
        <button
          className="btn btn--secondary"
          onClick={() => setActiveDeliveryView('jerusalem')}
        >
          שליח ירושלים
        </button>
        <button
          className="btn btn--secondary"
          onClick={() => setActiveDeliveryView('abroad')}
        >
          שליח חו"ל
        </button>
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
                    className={`waiting-list-item ${getStatusClass(
                      order.status
                    )} ${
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
                          <div className="waiting-list-item__caret">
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
                          <div className="waiting-list-item__caret">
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
                                {order.phoneNumbers?.length > 0 && (
                                  <div className="waiting-list-item__detail-line waiting-list-item__detail-line--phone">
                                    <div className="phone-number-chips">
                                      {order.phoneNumbers.map((p, idx) => (
                                        <button
                                          key={`${p}-${idx}`}
                                          type="button"
                                          className="action-chip phone-number-chip"
                                          onClick={(e) => {
                                            e.stopPropagation()
                                            openPhoneCallPopup(p)
                                          }}
                                          onPointerDown={(e) => e.stopPropagation()}
                                        >
                                          {p}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                )}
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
                              handleOpenAssignPopup(order.id)
                            }}
                          >
                            הוספה לשליח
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
                <span className="btn__label">משלוח חדש</span>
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
                  onKeyDown={focusNextOnEnter}
                  autoFocus
                  required
                />
              </div>

              <div className="form-field">
                <label className="form-field__label">
                  כתובת <span className="required">*</span>
                </label>
                <input
                  type="text"
                  className="form-field__input"
                  value={formData.address}
                  onChange={(e) =>
                    handleInputChange('address', e.target.value)
                  }
                  onKeyDown={focusNextOnEnter}
                  required
                />
              </div>

              <div className="form-field">
                <label className="form-field__label">טלפונים:</label>
                <div className="phone-add-row">
                  <input
                    type="tel"
                    className="form-field__input form-field__input--phone"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="+972..."
                    onKeyDown={(e) => {
                      if (e.key !== 'Enter') return
                      e.preventDefault()
                      handleAddPhoneNumber()
                    }}
                  />
                  <button
                    className="action-add-btn"
                    onClick={() => handleAddPhoneNumber()}
                    type="button"
                    aria-label="הוסף מספר טלפון"
                  >
                    <span className="action-add-btn__icon">+</span>
                  </button>
                </div>

                {formData.phoneNumbers.length > 0 && (
                  <div className="phone-list actions-container">
                    {formData.phoneNumbers.map((p, idx) => (
                      <div key={`${p}-${idx}`} className="action-chip">
                        <span className="action-chip__text">{p}</span>
                        <button
                          className="action-chip__remove"
                          onClick={() => handleRemovePhoneNumber(idx)}
                          type="button"
                          aria-label="הסר מספר טלפון"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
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
                  onKeyDown={focusNextOnEnter}
                  placeholder="0"
                />
              </div>
            </div>

            <div className="new-order-card__footer">
              <button
                className="btn btn--primary btn--wide"
                onClick={handleAddOrder}
              >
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
                  onKeyDown={focusNextOnEnter}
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

      {isAssignPopupOpen && assignOrderId && (
        <>
          <div
            className="modal-overlay"
            onClick={() => {
              setIsAssignPopupOpen(false)
              setAssignOrderId(null)
            }}
          />
          <div className="action-popup">
            <div className="action-popup__title">בחר שליח</div>
            <div className="action-popup__options">
              <button
                className="action-popup__option"
                onClick={() => handleAssignOrderToDelivery('jerusalem')}
              >
                שליח ירושלים
              </button>
              <button
                className="action-popup__option"
                onClick={() => handleAssignOrderToDelivery('abroad')}
              >
                שליח חו"ל
              </button>
            </div>
          </div>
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
                  כתובת <span className="required">*</span>
                </label>
                <input
                  type="text"
                  className="form-field__input"
                  value={editFormData.address}
                  onChange={(e) =>
                    setEditFormData({ ...editFormData, address: e.target.value })
                  }
                  onKeyDown={focusNextOnEnter}
                  autoFocus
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
                    onKeyDown={focusNextOnEnter}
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

      {activeDeliveryView && (
        <>
          <div
            className="waiting-list-overlay"
            onClick={() => setActiveDeliveryView(null)}
          />
          <div className="waiting-list-card">
            <div
              className="waiting-list-card__content"
              ref={deliveryListContentRef}
            >
              {activeDeliveryOrderedOrders.length === 0 ? (
                <div className="waiting-list-empty">אין הזמנות לשליח זה</div>
              ) : (
                <>
                  <div
                    ref={deliveryListStackRef}
                    className="delivery-list-stack"
                    style={{
                      transform:
                        deliveryInitialShiftPx !== 0
                          ? `translateY(-${deliveryInitialShiftPx}px)`
                          : undefined,
                    }}
                  >
                    {activeDeliveryOrderedOrders.map((order) => {
                    const isExpanded = expandedOrderId === order.id
                    const isSlidLeft =
                      slidDeliveryOrder?.id === order.id &&
                      slidDeliveryOrder.direction === 'left'
                    const isSlidRight =
                      slidDeliveryOrder?.id === order.id &&
                      slidDeliveryOrder.direction === 'right'

                    const canMarkDelivered =
                      order.status !== 'done' && !dragReorder
                    const deliveryKey =
                      activeDeliveryView === 'jerusalem'
                        ? 'jerusalem'
                        : 'abroad'

                    return (
                      <div
                        key={order.id}
                        className={`delivery-item ${
                          isSlidLeft
                            ? 'delivery-item--slid-left'
                            : isSlidRight
                              ? 'delivery-item--slid-right'
                              : ''
                        }`}
                      >
                        <div
                          className={`delivery-item__card ${getStatusClass(
                            order.status
                          )} ${
                            isExpanded ? 'waiting-list-item--expanded' : ''
                          } ${
                            dragReorder?.orderId === order.id
                              ? 'delivery-item__card--reorder-hidden'
                              : ''
                          }`}
                          data-order-id={order.id}
                          data-delivery-status={order.status}
                          data-draggable={
                            order.status === 'in_order' ? 'true' : 'false'
                          }
                          onPointerDown={(e) => {
                            if (e.button !== 0) return
                            const target = e.target as HTMLElement
                            if (target.closest('button')) return
                            if (dragReorder) return

                            const cardEl = e.currentTarget as HTMLElement
                            const rect = cardEl.getBoundingClientRect()
                            const contentRect0 =
                              deliveryListContentRef.current?.getBoundingClientRect() ??
                              { left: 0, top: 0 }
                            const contentScrollLeft0 =
                              deliveryListContentRef.current?.scrollLeft ?? 0
                            const contentScrollTop0 =
                              deliveryListContentRef.current?.scrollTop ?? 0
                            const x = e.clientX - rect.left

                            const third =
                              x <= rect.width / 3
                                ? 'left'
                                : x >= (2 * rect.width) / 3
                                  ? 'right'
                                  : 'middle'

                            pointerThirdRef.current = third
                            holdDragStartedRef.current = false
                            const startX = e.clientX
                            const startY = e.clientY

                            if (holdTimerRef.current) {
                              window.clearTimeout(holdTimerRef.current)
                            }

                            // Only start dragging after a short hold.
                            if (order.status === 'in_order') {
                              holdTimerRef.current = window.setTimeout(() => {
                                holdDragStartedRef.current = true
                                deliveryUserInteractingRef.current = true

                                setDragReorder({
                                  delivery: deliveryKey,
                                  orderId: order.id,
                                  offsetX: startX - rect.left,
                                  offsetY: startY - rect.top,
                                  contentLeft: contentRect0.left,
                                  contentTop: contentRect0.top,
                                  scrollLeft: contentScrollLeft0,
                                  scrollTop: contentScrollTop0,
                                  width: rect.width,
                                  height: rect.height,
                                  pointerX: startX,
                                  pointerY: startY,
                                })
                                dragLastInsertionIndexRef.current = null
                              }, 220)
                            }
                          }}
                          onPointerUp={(e) => {
                            if (e.button !== 0) return
                            const target = e.target as HTMLElement
                            if (target.closest('button')) return

                            if (holdTimerRef.current) {
                              window.clearTimeout(holdTimerRef.current)
                              holdTimerRef.current = null
                            }

                            deliveryUserInteractingRef.current = false

                            if (holdDragStartedRef.current) {
                              holdDragStartedRef.current = false
                              return
                            }

                            const third = pointerThirdRef.current
                            pointerThirdRef.current = null
                            if (!third) return

                            if (third === 'right' && canMarkDelivered) {
                              handleToggleSlideDeliveryOrder(order.id, 'left')
                              return
                            }
                            if (third === 'left' && canMarkDelivered) {
                              handleToggleSlideDeliveryOrder(order.id, 'right')
                              return
                            }
                            if (third === 'middle') {
                              toggleOrderExpansion(order.id)
                            }
                          }}
                          onPointerCancel={() => {
                            if (holdTimerRef.current) {
                              window.clearTimeout(holdTimerRef.current)
                              holdTimerRef.current = null
                            }
                            holdDragStartedRef.current = false
                            pointerThirdRef.current = null
                            deliveryUserInteractingRef.current = false
                          }}
                        >
                          {!isExpanded && (
                            <div className="waiting-list-item__header">
                              <div className="waiting-list-item__right">
                                <div className="waiting-list-item__name">
                                  {order.name}
                                </div>
                                <div className="waiting-list-item__address">
                                  {order.address}
                                </div>
                              </div>
                              <div className="waiting-list-item__left">
                                <div className="waiting-list-item__caret">
                                  <span
                                    className={`waiting-list-item__arrow ${
                                      isExpanded
                                        ? 'waiting-list-item__arrow--up'
                                        : ''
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
                                    <div
                                      key={idx}
                                      className="waiting-list-item__action-chip"
                                    >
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
                                <div className="waiting-list-item__caret">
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
                              {order.phoneNumbers?.length > 0 && (
                                <div className="waiting-list-item__detail-line waiting-list-item__detail-line--phone">
                                  <div className="phone-number-chips">
                                    {order.phoneNumbers.map((p, idx) => (
                                      <button
                                        key={`${p}-${idx}`}
                                        type="button"
                                        className="action-chip phone-number-chip"
                                        onClick={(e) => {
                                          e.stopPropagation()
                                          openPhoneCallPopup(p)
                                        }}
                                        onPointerDown={(e) =>
                                          e.stopPropagation()
                                        }
                                      >
                                        {p}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}
                              {order.collection && (
                                <>
                                  <div className="waiting-list-item__divider waiting-list-item__divider--collection-top" />
                                  <div className="waiting-list-item__detail-line waiting-list-item__detail-line--collection">
                                    גביה: {order.collection}
                                  </div>
                                  <div className="waiting-list-item__divider waiting-list-item__divider--collection-bottom" />
                                </>
                              )}
                              {!order.collection && (
                                <div className="waiting-list-item__divider" />
                              )}
                              <div className="waiting-list-item__detail-actions-stacked">
                                {order.actions.map((action, idx) => (
                                  <div
                                    key={idx}
                                    className="waiting-list-item__action-chip"
                                  >
                                    {getActionLabel(action)}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                          {/* Click/hold logic is handled on the card itself (right/middle/left thirds). */}
                        </div>

                        {isSlidLeft && order.status !== 'done' && !dragReorder && (
                          <button
                            className="delivery-item__delivered-btn"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleMarkDelivered(order.id, deliveryKey)
                            }}
                          >
                            נמסר
                          </button>
                        )}

                        {isSlidRight && order.status !== 'done' && !dragReorder && (
                          <button
                            className="delivery-item__cancel-btn"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleCancelDeliveryOrder(order.id, deliveryKey)
                            }}
                          >
                            ביטול
                          </button>
                        )}
                      </div>
                    )
                    })}
                  </div>
                  <div className="delivery-list-spacer" aria-hidden="true" />
                </>
              )}

              {dragReorder && draggedOrder && (
                <div
                  className={`delivery-item__card ${getStatusClass(
                    draggedOrder.status
                  )} delivery-item__card--reorder-ghost`}
                  style={{
                    width: dragReorder.width,
                    height: dragReorder.height,
                    left:
                      dragReorder.pointerX -
                      dragReorder.contentLeft -
                      dragReorder.offsetX +
                      dragReorder.scrollLeft,
                    top:
                      dragReorder.pointerY -
                      dragReorder.contentTop -
                      dragReorder.offsetY +
                      dragReorder.scrollTop,
                    transform: 'none',
                  }}
                  aria-hidden="true"
                >
                  <div className="waiting-list-item__header">
                    <div className="waiting-list-item__right">
                      <div className="waiting-list-item__name">
                        {draggedOrder.name}
                      </div>
                      <div className="waiting-list-item__address">
                        {draggedOrder.address}
                      </div>
                    </div>
                    <div className="waiting-list-item__left">
                      <div className="waiting-list-item__caret">
                        <span className="waiting-list-item__arrow">^</span>
                        {draggedOrder.collection && (
                          <span className="waiting-list-item__indicator" />
                        )}
                      </div>
                      <div className="waiting-list-item__actions-row">
                        {draggedOrder.actions.map((action, idx) => (
                          <div
                            key={idx}
                            className="waiting-list-item__action-chip"
                          >
                            {getActionLabel(action)}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {phoneCallPopup && (
        <>
          <div
            className="phone-call-overlay"
            onClick={() => setPhoneCallPopup(null)}
          />
          <div className="phone-call-popup" role="dialog" aria-modal="true">
            <div className="phone-call-popup__title">חייג</div>
            <div className="phone-call-popup__number">
              {phoneCallPopup.phone}
            </div>
            <div className="phone-call-popup__actions">
              <button
                className="btn btn--primary"
                onClick={(e) => {
                  e.stopPropagation()
                  callPhone()
                }}
                type="button"
              >
                חייג
              </button>
              <button
                className="btn btn--secondary"
                onClick={(e) => {
                  e.stopPropagation()
                  setPhoneCallPopup(null)
                }}
                type="button"
              >
                סגור
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default App
