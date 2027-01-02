import { gql } from "@apollo/client/core";

export const ATELIER_FIELDS = gql`
  fragment AtelierFields on Atelier {
    id
    name
    slug
    description
    logoUrl
    city
    countryCode
    isOwner
  }
`;

export const ATELIER = gql`
  query Atelier($id: ID!) {
    atelier(id: $id) {
      ...AtelierFields
      viewerPermissions
    }
  }
  ${ATELIER_FIELDS}
`;

export const ATELIER_ROLES = gql`
  query AtelierRoles($atelierId: ID!) {
    atelierRoles(atelierId: $atelierId) {
      id
      name
      permissions
      isDefault
    }
  }
`;

export const ATELIER_ACTIVITY = gql`
  query AtelierActivity($atelierId: ID!) {
    atelierActivity(atelierId: $atelierId) {
      id
      action
      actorName
      memberName
      oldRole
      newRole
      roleName
      permission
      allowed
      orderId
      createdAt
    }
  }
`;

export const ATELIER_INVITATION_FIELDS = gql`
  fragment AtelierInvitationFields on AtelierInvitation {
    id
    contact
    roleName
    status
    createdAt
    expiresAt
  }
`;

export const ATELIER_INVITATIONS = gql`
  query AtelierInvitations($atelierId: ID!) {
    atelierInvitations(atelierId: $atelierId) {
      ...AtelierInvitationFields
    }
  }
  ${ATELIER_INVITATION_FIELDS}
`;

export const ATELIER_INVITE = gql`
  query AtelierInvite($token: String!) {
    atelierInvite(token: $token) {
      atelierName
      atelierLogoUrl
      roleName
    }
  }
`;

export const ATELIER_MEMBERS = gql`
  query AtelierMembers($atelierId: ID!) {
    atelierMembers(atelierId: $atelierId) {
      userId
      name
      avatarUrl
      roleId
      roleName
      isOwner
      isYou
      joinedAt
      skills
      availability
      awayUntil
      openWork
    }
  }
`;

export const ATELIER_INSIGHTS = gql`
  query AtelierInsights($atelierId: ID!, $from: Date!, $to: Date!) {
    atelierInsights(atelierId: $atelierId, from: $from, to: $to) {
      userId
      name
      started
      openNow
      finished
      avgStepHours
      onTimeRate
      changesRequested
    }
  }
`;

export const ATELIER_FINANCE = gql`
  query AtelierFinance($atelierId: ID!, $from: Date!, $to: Date!) {
    atelierFinance(atelierId: $atelierId, from: $from, to: $to) {
      list
      count
      totalPesewas
    }
  }
`;

export const ATELIER_FINANCE_ENTRIES = gql`
  query AtelierFinanceEntries(
    $atelierId: ID!
    $from: Date!
    $to: Date!
    $list: AtelierFinanceList!
    $page: Int!
  ) {
    atelierFinanceEntries(
      atelierId: $atelierId
      from: $from
      to: $to
      list: $list
      page: $page
    ) {
      hasMore
      entries {
        id
        orderId
        orderReference
        label
        amountPesewas
        feePesewas
        status
        date
      }
    }
  }
`;
