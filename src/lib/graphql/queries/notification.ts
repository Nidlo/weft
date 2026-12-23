import { gql } from "@apollo/client/core";

export const MY_NOTIFICATIONS = gql`
  query MyNotifications($first: Int, $page: Int) {
    myNotifications(first: $first, page: $page) {
      data {
        id
        type
        typeLabel
        typeIcon
        title
        body
        data
        actionUrl
        readAt
        createdAt
      }
      paginatorInfo {
        count
        hasMorePages
        endCursor
      }
    }
  }
`;

export const UNREAD_NOTIFICATIONS_COUNT = gql`
  query UnreadNotificationsCount {
    unreadNotificationsCount
  }
`;

export const NOTIFICATION_MATRIX = gql`
  query NotificationMatrix {
    notificationMatrix {
      quietHoursStart
      quietHoursEnd
      rows {
        category
        label
        types
        cells {
          channel
          enabled
          available
        }
      }
    }
  }
`;
