import { gql } from "@apollo/client/core";

export const CREATE_ORDER = gql`
  mutation CreateOrder($input: CreateOrderInput!) {
    createOrder(input: $input) {
      id
      clientId
      designerId
      measurementId
      blueprint
      status
      budgetMin
      budgetMax
      deadline
      isRush
      notes
      createdAt
    }
  }
`;

export const UPLOAD_REFERENCE_IMAGE = gql`
  mutation UploadReferenceImage($file: Upload!) {
    uploadReferenceImage(file: $file) {
      url
      thumbnailUrl
      publicId
    }
  }
`;

export const CREATE_INTERNAL_ORDER = gql`
  mutation CreateInternalOrder($input: CreateInternalOrderInput!) {
    createInternalOrder(input: $input) {
      id
      clientId
      designerId
      measurementId
      blueprint
      status
      isInternal
      budgetMin
      budgetMax
      confirmedPrice
      clientPhone
      clientName
      hasLinkedClient
      deadline
      deadlineStart
      isRush
      notes
      createdAt
    }
  }
`;

export const UPDATE_ORDER = gql`
  mutation UpdateOrder($input: UpdateOrderInput!) {
    updateOrder(input: $input) {
      id
      clientId
      designerId
      measurementId
      blueprint
      status
      budgetMin
      budgetMax
      confirmedPrice
      deadline
      deadlineStart
      notes
      clientPhone
      clientName
      clientDisplayName
      hasLinkedClient
      isInternal
      createdAt
    }
  }
`;

export const CREATE_BLUEPRINT_OPTION = gql`
  mutation CreateBlueprintOption(
    $category: String!
    $value: String!
    $label: String!
  ) {
    createBlueprintOption(category: $category, value: $value, label: $label) {
      value
      label
    }
  }
`;

export const RESPOND_TO_ORDER = gql`
  mutation RespondToOrder($input: RespondToOrderInput!) {
    respondToOrder(input: $input) {
      id
      status
      counterPrice
      confirmedPrice
      declineReason
    }
  }
`;

export const PROPOSE_ORDER_PRICE = gql`
  mutation ProposeOrderPrice($input: ProposeOrderPriceInput!) {
    proposeOrderPrice(input: $input) {
      id
      counterPrice
    }
  }
`;

export const ACCEPT_OFFER = gql`
  mutation AcceptOffer($offerId: ID!) {
    acceptOffer(offerId: $offerId) {
      id
      status
      confirmedPrice
      counterPrice
      deadline
    }
  }
`;

export const DECLINE_OFFER = gql`
  mutation DeclineOffer($offerId: ID!) {
    declineOffer(offerId: $offerId) {
      id
      counterPrice
    }
  }
`;

export const UPDATE_ORDER_STATUS = gql`
  mutation UpdateOrderStatus($input: UpdateOrderStatusInput!) {
    updateOrderStatus(input: $input) {
      id
      status
    }
  }
`;

export const POST_CHECK_IN = gql`
  mutation PostCheckIn($orderId: ID!, $note: String!, $photos: [Upload!]) {
    postCheckIn(orderId: $orderId, note: $note, photos: $photos) {
      id
    }
  }
`;

export const APPROVE_CHECK_IN = gql`
  mutation ApproveCheckIn($orderId: ID!) {
    approveCheckIn(orderId: $orderId) {
      id
    }
  }
`;

export const REQUEST_CHECK_IN_CHANGES = gql`
  mutation RequestCheckInChanges($orderId: ID!, $note: String!) {
    requestCheckInChanges(orderId: $orderId, note: $note) {
      id
    }
  }
`;

export const LOG_ORDER_CALL = gql`
  mutation LogOrderCall($orderId: ID!, $note: String!) {
    logOrderCall(orderId: $orderId, note: $note) {
      id
    }
  }
`;

export const CANCEL_ORDER = gql`
  mutation CancelOrder($orderId: ID!, $reason: String) {
    cancelOrder(orderId: $orderId, reason: $reason) {
      id
      status
      cancelReason
      cancelledAt
    }
  }
`;

export const PAUSE_ORDER = gql`
  mutation PauseOrder($orderId: ID!, $reason: String!) {
    pauseOrder(orderId: $orderId, reason: $reason) {
      id
      initiatorId
      initiatorRole
      clientId
      designerId
      blueprint
      budgetMin
      budgetMax
      proposedDeadline
      status
      currentTurn
      convertedOrderId
      pausedFromOrderId
      createdAt
      updatedAt
    }
  }
`;

export const RESUME_ORDER = gql`
  mutation ResumeOrder($input: ResumeOrderInput!) {
    resumeOrder(input: $input) {
      id
      status
      deadline
      blueprint
      budgetMin
      budgetMax
    }
  }
`;

export const CONFIRM_DELIVERY = gql`
  mutation ConfirmDelivery($orderId: ID!) {
    confirmDelivery(orderId: $orderId) {
      id
      status
      deliveredAt
    }
  }
`;

export const ADD_ITEM = gql`
  mutation AddItem($input: AddItemInput!) {
    addItem(input: $input) {
      id
      orderId
      itemType
      name
      description
      metadata {
        label
        value
      }
      unitCost
      quantity
      totalCost
      isPurchased
      createdAt
    }
  }
`;

export const TOGGLE_PURCHASED = gql`
  mutation TogglePurchased($itemId: ID!) {
    togglePurchased(itemId: $itemId) {
      id
      isPurchased
    }
  }
`;

export const REMOVE_ITEM = gql`
  mutation RemoveItem($itemId: ID!) {
    removeItem(itemId: $itemId)
  }
`;

export const SET_ORDER_GARMENT_EASE = gql`
  mutation SetOrderGarmentEase($input: SetOrderGarmentEaseInput!) {
    setOrderGarmentEase(input: $input) {
      id
      orderId
      section
      field
      deltaMm
      note
      createdBy {
        id
        fullName
      }
      createdAt
      updatedAt
    }
  }
`;

export const CLEAR_ORDER_GARMENT_EASE = gql`
  mutation ClearOrderGarmentEase(
    $orderId: ID!
    $section: String!
    $field: String!
  ) {
    clearOrderGarmentEase(orderId: $orderId, section: $section, field: $field)
  }
`;

export const SET_PAYMENT_SCHEDULE = gql`
  mutation SetPaymentSchedule($input: SetPaymentScheduleInput!) {
    setPaymentSchedule(input: $input) {
      id
      confirmedPrice
      paymentSchedule {
        id
        orderId
        stage
        stageLabel
        percentX100
        amountPesewas
        position
      }
      paymentSummary {
        depositStatus
        balanceStatus
        depositAmount
        balanceAmount
      }
    }
  }
`;

export const CREATE_PAYMENT_LINK = gql`
  mutation CreatePaymentLink($input: CreatePaymentLinkInput!) {
    createPaymentLink(input: $input) {
      id
      orderId
      scheduleItemId
      label
      amountPesewas
      token
      status
      statusLabel
      usedAt
      createdAt
      paymentId
    }
  }
`;

export const REVOKE_PAYMENT_LINK = gql`
  mutation RevokePaymentLink($linkId: ID!) {
    revokePaymentLink(linkId: $linkId) {
      id
      status
      statusLabel
    }
  }
`;

export const LOG_MANUAL_WHATSAPP_SEND = gql`
  mutation LogManualWhatsappSend($orderId: ID!) {
    logManualWhatsappSend(orderId: $orderId)
  }
`;

export const ASSIGN_ORDER = gql`
  mutation AssignOrder(
    $orderId: ID!
    $userId: ID!
    $instructions: String!
    $stepId: ID
    $stage: String
  ) {
    assignOrder(
      orderId: $orderId
      userId: $userId
      instructions: $instructions
      stepId: $stepId
      stage: $stage
    ) {
      id
    }
  }
`;

export const HAND_OFF_ORDER_ASSIGNMENT = gql`
  mutation HandOffOrderAssignment($id: ID!, $toUserId: ID!, $note: String!) {
    handOffOrderAssignment(id: $id, toUserId: $toUserId, note: $note) {
      id
    }
  }
`;

export const RELEASE_ORDER_ASSIGNMENT = gql`
  mutation ReleaseOrderAssignment($id: ID!) {
    releaseOrderAssignment(id: $id)
  }
`;

export const INVITE_ORDER_COLLABORATOR = gql`
  mutation InviteOrderCollaborator(
    $orderId: ID!
    $contact: String!
    $instructions: String!
  ) {
    inviteOrderCollaborator(
      orderId: $orderId
      contact: $contact
      instructions: $instructions
    ) {
      id
      link
    }
  }
`;

export const REVOKE_ORDER_COLLABORATOR_INVITE = gql`
  mutation RevokeOrderCollaboratorInvite($id: ID!) {
    revokeOrderCollaboratorInvite(id: $id)
  }
`;

export const ACCEPT_ORDER_COLLABORATOR_INVITE = gql`
  mutation AcceptOrderCollaboratorInvite($token: String!) {
    acceptOrderCollaboratorInvite(token: $token) {
      id
      order {
        id
      }
    }
  }
`;

export const OPEN_DISPUTE = gql`
  mutation OpenDispute($orderId: ID!, $reason: String!, $photos: [Upload!]) {
    openDispute(orderId: $orderId, reason: $reason, photos: $photos) {
      id
    }
  }
`;

export const ADD_DISPUTE_EVIDENCE = gql`
  mutation AddDisputeEvidence(
    $disputeId: ID!
    $photos: [Upload!]!
    $note: String
  ) {
    addDisputeEvidence(disputeId: $disputeId, photos: $photos, note: $note) {
      id
    }
  }
`;
