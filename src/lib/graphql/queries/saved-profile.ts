import { gql } from "@apollo/client/core";

export const SAVED_PROFILE_IDS = gql`
  query SavedProfileIds {
    savedProfileIds
  }
`;

export const SAVED_PROFILES = gql`
  query SavedProfiles {
    savedProfiles {
      designers {
        id
        firstName
        lastName
        fullName
        displayName
        slug
        avatarUrl
        city
        specializations
        pricingMin
        pricingMax
        ratingAvg
        totalReviews
        ordersCompleted
        isAcceptingOrders
        backOn
        profileCompleteness
        distance
      }
      ateliers {
        id
        name
        slug
        logoUrl
        city
      }
    }
  }
`;
