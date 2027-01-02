import { gql } from "@apollo/client/core";
import {
  ATELIER_FIELDS,
  ATELIER_INVITATION_FIELDS,
} from "@/lib/graphql/queries/atelier";

export const CREATE_ATELIER = gql`
  mutation CreateAtelier($input: AtelierInput!) {
    createAtelier(input: $input) {
      ...AtelierFields
    }
  }
  ${ATELIER_FIELDS}
`;

export const UPDATE_ATELIER = gql`
  mutation UpdateAtelier($id: ID!, $input: AtelierInput!) {
    updateAtelier(id: $id, input: $input) {
      ...AtelierFields
    }
  }
  ${ATELIER_FIELDS}
`;

export const UPDATE_ATELIER_LOGO = gql`
  mutation UpdateAtelierLogo($id: ID!, $file: Upload!) {
    updateAtelierLogo(id: $id, file: $file) {
      id
      logoUrl
    }
  }
`;

export const CLOSE_ATELIER = gql`
  mutation CloseAtelier($id: ID!) {
    closeAtelier(id: $id)
  }
`;

export const INVITE_TO_ATELIER = gql`
  mutation InviteToAtelier($atelierId: ID!, $roleId: ID!, $contact: String) {
    inviteToAtelier(atelierId: $atelierId, roleId: $roleId, contact: $contact) {
      link
      invitation {
        ...AtelierInvitationFields
      }
    }
  }
  ${ATELIER_INVITATION_FIELDS}
`;

export const REVOKE_ATELIER_INVITATION = gql`
  mutation RevokeAtelierInvitation($id: ID!) {
    revokeAtelierInvitation(id: $id) {
      ...AtelierInvitationFields
    }
  }
  ${ATELIER_INVITATION_FIELDS}
`;

export const ACCEPT_ATELIER_INVITE = gql`
  mutation AcceptAtelierInvite($token: String!) {
    acceptAtelierInvite(token: $token) {
      id
      name
    }
  }
`;

export const LEAVE_ATELIER = gql`
  mutation LeaveAtelier($atelierId: ID!) {
    leaveAtelier(atelierId: $atelierId)
  }
`;

export const REMOVE_ATELIER_MEMBER = gql`
  mutation RemoveAtelierMember($atelierId: ID!, $userId: ID!) {
    removeAtelierMember(atelierId: $atelierId, userId: $userId)
  }
`;

export const TRANSFER_ATELIER = gql`
  mutation TransferAtelier($id: ID!, $newOwnerId: ID!) {
    transferAtelier(id: $id, newOwnerId: $newOwnerId) {
      ...AtelierFields
    }
  }
  ${ATELIER_FIELDS}
`;

const ATELIER_ROLE_FIELDS = gql`
  fragment AtelierRoleFields on AtelierRole {
    id
    name
    permissions
    isDefault
  }
`;

export const CREATE_ATELIER_ROLE = gql`
  mutation CreateAtelierRole($atelierId: ID!, $input: AtelierRoleInput!) {
    createAtelierRole(atelierId: $atelierId, input: $input) {
      ...AtelierRoleFields
    }
  }
  ${ATELIER_ROLE_FIELDS}
`;

export const UPDATE_ATELIER_ROLE = gql`
  mutation UpdateAtelierRole($id: ID!, $input: AtelierRoleInput!) {
    updateAtelierRole(id: $id, input: $input) {
      ...AtelierRoleFields
    }
  }
  ${ATELIER_ROLE_FIELDS}
`;

export const DELETE_ATELIER_ROLE = gql`
  mutation DeleteAtelierRole($id: ID!) {
    deleteAtelierRole(id: $id)
  }
`;

export const SET_ATELIER_MEMBER_ROLE = gql`
  mutation SetAtelierMemberRole($atelierId: ID!, $userId: ID!, $roleId: ID!) {
    setAtelierMemberRole(
      atelierId: $atelierId
      userId: $userId
      roleId: $roleId
    )
  }
`;

export const SET_ORDER_MEMBER_PERMISSION = gql`
  mutation SetOrderMemberPermission(
    $orderId: ID!
    $userId: ID!
    $permission: String!
    $allowed: Boolean
  ) {
    setOrderMemberPermission(
      orderId: $orderId
      userId: $userId
      permission: $permission
      allowed: $allowed
    )
  }
`;

export const UPDATE_ATELIER_MEMBER = gql`
  mutation UpdateAtelierMember(
    $atelierId: ID!
    $userId: ID!
    $skills: [String!]!
    $availability: String!
    $awayUntil: Date
  ) {
    updateAtelierMember(
      atelierId: $atelierId
      userId: $userId
      skills: $skills
      availability: $availability
      awayUntil: $awayUntil
    ) {
      userId
      skills
      availability
      awayUntil
      openWork
    }
  }
`;
