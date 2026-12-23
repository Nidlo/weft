import { gql } from "@apollo/client/core";

export const REGISTER_FCM_TOKEN = gql`
  mutation RegisterFcmToken($token: String!) {
    registerFcmToken(token: $token)
  }
`;

export const MARK_NOTIFICATION_READ = gql`
  mutation MarkNotificationRead($id: ID!) {
    markNotificationRead(id: $id) {
      id
      readAt
    }
  }
`;

export const MARK_ALL_NOTIFICATIONS_READ = gql`
  mutation MarkAllNotificationsRead {
    markAllNotificationsRead
  }
`;

export const SET_NOTIFICATION_PREFERENCE = gql`
  mutation SetNotificationPreference(
    $category: NotificationCategoryKey!
    $channel: NotificationChannelKey!
    $enabled: Boolean!
  ) {
    setNotificationPreference(
      category: $category
      channel: $channel
      enabled: $enabled
    ) {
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
`;

export const SEND_TEST_MESSAGE = gql`
  mutation SendTestMessage($channel: NotificationChannelKey!) {
    sendTestMessage(channel: $channel)
  }
`;

export const UPDATE_QUIET_HOURS = gql`
  mutation UpdateQuietHours($start: String, $end: String) {
    updateQuietHours(start: $start, end: $end)
  }
`;
