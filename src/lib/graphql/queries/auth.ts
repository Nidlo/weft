import { gql } from "@apollo/client/core";

export const ME_QUERY = gql`
  query Me {
    me {
      id
      firstName
      lastName
      otherNames
      fullName
      heightCm
      phone
      email
      avatarUrl
      city
      region
      countryCode
      locationLat
      locationLng
      addressLine
      postalCode
      formattedAddress
      isVerified
      isDesigner
      isOnboarded
      emailVerifiedAt
      isImpersonated
      impersonatorEmail
      termsAcceptedVersion
      tourProgress
      isClient
      activeContext
      features
      designerProfile {
        slug
        profileViewsCount
        profileViewsThisWeek
        ratingAvg
        totalReviews
        profileCompleteness
        profileCompletenessChecklist
      }
    }
  }
`;

export const LEGAL_VERSIONS = gql`
  query LegalVersions {
    legalVersions {
      termsVersion
      privacyVersion
    }
  }
`;

export const AUTH_OPTIONS = gql`
  query AuthOptions {
    authOptions {
      legacyPhoneLogin
    }
  }
`;

export const MY_CONTEXTS = gql`
  query MyContexts {
    myContexts {
      kind
      id
      name
      logoUrl
    }
  }
`;
