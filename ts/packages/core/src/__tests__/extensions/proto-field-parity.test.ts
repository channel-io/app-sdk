import {
  IssueCreateCommentInputSchema,
  IssueCreateCommentOutputSchema,
  IssueCreateChoiceSchema,
  IssueCreateFieldValueSchema,
  IssueCreateFormFieldSchema,
  IssueCreateValuesSchema,
  IssueCreateSelectedValuesSchema,
  IssueCreateSchemaPageSchema,
  IssueGetCreateSchemaInputSchema,
  IssueGetCreateSchemaOutputSchema,
  IssueCreateIssueInputSchema,
  IssueCreateIssueOutputSchema,
  IssueUpdateFormFieldSchema,
  IssueUpdateFieldPatchSchema,
  IssueGetUpdateSchemaInputSchema,
  IssueGetUpdateSchemaOutputSchema,
  IssueUpdateIssueInputSchema,
  IssueUpdateIssueOutputSchema,
  IssueActorSchema,
  IssueTagSchema,
  IssuePrioritySchema,
  IssueFieldErrorSchema,
  IssueRecoverySchema,
  IssueSubscriptionStartInputSchema,
  IssueSubscriptionStartOutputSchema,
  IssueSubscriptionStopInputSchema,
  IssueSubscriptionStopOutputSchema,
  ExternalIssueSchema,
  IssueProviderStateSchema,
  IssueErrorSchema,
  IssueTransitionInputSchema,
  IssueTransitionSchema,
  IssueSearchIssuesInputSchema,
  IssueSearchIssuesOutputSchema,
  IssueGetIssueInputSchema,
  IssueGetIssueOutputSchema,
  IssueGetIssuesInputSchema,
  IssueGetIssuesOutputSchema,
  IssueGetIssueTransitionsInputSchema,
  IssueGetIssueTransitionsOutputSchema,
  IssueExecuteIssueTransitionInputSchema,
  IssueExecuteIssueTransitionOutputSchema,
} from "../../extensions/issue.js";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  ApiKeyFieldSchema,
  AppCapabilitiesSchema,
  AddressSchema,
  AttendeeSchema,
  BankAccountSchema,
  BookingSchema,
  CalendarSchema,
  ChangeWmsShippingAddressInputSchema,
  ClaimabilitySchema,
  ClaimReasonSchema,
  ClaimSchema,
  CommandChoiceSchema,
  CommandConfigSchema,
  CommandNameDescI18nSchema,
  CommandNameI18nSchema,
  CommandParamDefI18nSchema,
  CommandParamDefinitionSchema,
  CommandResultSchema,
  ConfigBlockSchema,
  ConfigChoiceSchema,
  ConfigConditionSchema,
  ConfigChoicesSourceSchema,
  ConfigDraftResolutionOutputSchema,
  ConfigActionResultSchema,
  ConfigActionRedirectSchema,
  ConfigDraftResolutionParamsSchema,
  ConfigFieldSchema,
  ConfigHooksSchema,
  ConfigInlineLinkSchema,
  LocalizedConfigTextSchema,
  ConfigOAuthAdditionalParamSchema,
  ConfigOAuthClientCredentialsSchema,
  ConfigOAuthSchema,
  ConfigResolvedValueTargetSchema,
  ConfigValidationErrorSchema,
  ConfigValidationNoticeSchema,
  CredentialValidationInputSchema,
  CredentialValidationResultSchema,
  CustomTabActionResultSchema,
  CustomTabConfigSchema,
  CustomTabNameI18nSchema,
  AuthorizeQueryInputSchema,
  AuthorizeQueryOutputSchema,
  DataSourceCatalogSchema,
  DataSourceColumnSchema,
  DataSourceManagerPermissionSchema,
  DataSourceTableDefinitionSchema,
  DataSourceTableListingSchema,
  DataSourceTableSchema,
  DataSourceQueryFilterSchema,
  DataSourceQueryTableAccessSchema,
  DefectInfoSchema,
  DescribeTableInputSchema,
  DescribeTableOutputSchema,
  EventTypeSchema,
  FieldConfigSchema,
  FulfillmentItemSchema,
  FulfillmentSchema,
  GetAlfTasksInputSchema,
  GetAlfTasksResponseSchema,
  GetAuthConfigOutputSchema,
  GetCommandsOutputSchema,
  GetConfigSchemaOutputSchema,
  GetCustomTabsOutputSchema,
  GetHooksOutputSchema,
  GetNotebooksInputSchema,
  GetNotebooksResponseSchema,
  GetPollingTargetChannelsInputSchema,
  GetPollingTargetChannelsOutputSchema,
  GetPollingTargetManagersInputSchema,
  GetPollingTargetManagersOutputSchema,
  GetPollersOutputSchema,
  GetStoreProfileInputSchema,
  GetWidgetsOutputSchema,
  GetWmsOrderInputSchema,
  GetWmsOrderOutputSchema,
  GetWmsOrdersInputSchema,
  GetWmsOrdersOutputSchema,
  GetWmsShopIdInputSchema,
  GetWmsShopIdOutputSchema,
  GetWmsSupportedCommercesInputSchema,
  GetWmsSupportedCommercesOutputSchema,
  HookConfigSchema,
  OAuthFlowHookInputSchema,
  OAuthFlowHookResultSchema,
  OAuthStepDisplaySchema,
  OAuthStepLocalizedTextSchema,
  OAuthFlowStepSchema,
  TeamChatMessageCreatedHookInputSchema,
  TeamChatMessageCreatedHookResultSchema,
  UserChatOpenedHookInputSchema,
  UserChatOpenedHookResultSchema,
  InboxGetCustomEditorWamInputSchema,
  InboxGetMediumMessageErrorReasonInputSchema,
  InboxGetMediumMessageErrorReasonOutputSchema,
  InboxGetMediumTopicSelectorWamInputSchema,
  InboxGetReplyModeInputSchema,
  InboxGetReplyModeOutputSchema,
  InboxGetWritingTypesInputSchema,
  InboxGetWritingTypesOutputSchema,
  InboxOnMediumUserChatClosedInputSchema,
  InboxOnMediumUserChatClosedOutputSchema,
  ListCatalogsInputSchema,
  ListCatalogsOutputSchema,
  ListTablesInputSchema,
  ListTablesOutputSchema,
  MailRelayCommonHeadersSchema,
  MailRelayHeaderSchema,
  MailRelayInboundInputSchema,
  MailRelayInboundOutputSchema,
  MailRelayMailSchema,
  MailRelayReceiptSchema,
  MemoryDefinitionSchema,
  MessagingAlfSchema,
  MessagingContactSchema,
  MessagingCustomPayloadSchema,
  MessagingMediumProfileSchema,
  MessagingMeetSchema,
  MessagingMessageButtonSchema,
  MessagingMessageFileSchema,
  MessagingMessageSchema,
  MessagingMessageThreadSchema,
  MessagingPrebuiltMessageSchema,
  MessagingUnavailableReasonSchema,
  MessagingUserChatSchema,
  MessagingUserSchema,
  MessagingWamResultSchema,
  MessagingWritingTypeMapSchema,
  MessagingWritingTypeStateSchema,
  NameDescI18nSchema,
  OAuthConfigSchema,
  OAuthConfigBindingSchema,
  OAuthConnectionConfigSchema,
  OAuthConfigTargetSchema,
  ResolveAuthConfigInputSchema,
  ResolveAuthConfigOutputSchema,
  OAuthProviderLocalizedTextSchema,
  OAuthProviderSchema,
  OAuthScopedParamValueSchema,
  OAuthAuthorizationRequestMappingSchema,
  OAuthTokenRequestMappingSchema,
  OAuthTokenResponseMappingSchema,
  OnMediumMessageCreatedInputSchema,
  OnMediumMessageCreatedOutputSchema,
  OperationOptionsSchema,
  BuyerSchema,
  OrderItemSchema,
  OrderClaimItemSchema,
  OrderExchangeItemSchema,
  OrderSchema,
  MetafieldSchema,
  OrderAttributeSchema,
  PaymentSchema,
  ShippingLineSchema,
  TaxLineSchema,
  TransactionSchema,
  AppNotebookSchema,
  NotebookCellSchema,
  NotebookLayoutColumnSchema,
  NotebookLayoutRowSchema,
  NotebookPayloadSchema,
  NotebookTabSchema,
  PollingPollerSchema,
  PollingManagerTargetSchema,
  GetSuggestionTriggersInputSchema,
  SuggestionTriggersSchema,
  GetSuggestionTriggersOutputSchema,
  PrebuiltBuildMediumTopicsInputSchema,
  PrebuiltBuildMediumTopicsOutputSchema,
  PrebuiltGetCustomEditorWamInputSchema,
  PrebuiltGetDefaultOptionsInputSchema,
  PrebuiltGetDefaultOptionsOutputSchema,
  PrebuiltGetMediumTopicBuilderSelectorWamInputSchema,
  PrebuiltGetWritingTypesInputSchema,
  PrebuiltGetWritingTypesOutputSchema,
  PrebuiltValidateEntityInputSchema,
  PrebuiltValidateEntityOutputSchema,
  PredefinedTaskSchema,
  RestoreWmsOrderInputSchema,
  StoreFaqSchema,
  StoreProfileImageSchema,
  StoreProfileIntroSchema,
  StoreProfileLocalizedContentSchema,
  StoreProfileMetadataSchema,
  TimeSlotSchema,
  ValidateCredentialsOutputSchema,
  ValidateStoredConfigOutputSchema,
  WebhookBodyRefSchema,
  WebhookConfigSchema,
  WebhookResponseSchema,
  WidgetActionResultSchema,
  WidgetConfigSchema,
  WmsDeliverySchema,
  WmsOrderItemSchema,
  WmsOrderSchema,
  WmsShippingInfoSchema,
  WmsSuccessOutputSchema,
  WorkflowNodeSchema,
} from "../../extensions/index.js";
import {
  CancelWmsOrderInputSchema,
  ExchangeWmsOrderInputSchema,
  ReturnWmsOrderInputSchema,
  WmsAppCapabilitiesSchema,
  WmsDeliveryV2Schema,
  WmsGetAppConfigsInputSchema,
  WmsGetAppConfigsOutputSchema,
  WmsIdentifierSchema,
  WmsOperationOptionsSchema,
  WmsOrderActionInputSchema,
  WmsOrderActionOutputSchema,
  WmsOrderCancelInputSchema,
  WmsOrderChangeShippingAddressInputSchema,
  WmsOrderClaimItemSchema,
  WmsOrderExchangeInputSchema,
  WmsOrderGetExchangeableItemsInputSchema,
  WmsOrderGetExchangeableItemsOutputSchema,
  WmsExchangeableItemSchema,
  WmsExchangeableVariantSchema,
  WmsVariantOptionSchema,
  WmsOrderReturnInputSchema,
  WmsOrderGetOrdersInputSchema,
  WmsOrderGetOrdersOutputSchema,
  WmsOrderItemV2Schema,
  WmsOrderV2Schema,
} from "../../extensions/wms.js";
import {
  CommerceOrderBundleItemSchema,
  CommerceOrderClaimabilitySchema,
  CommerceOrderItemSchema,
  CommerceOrderSchema,
  CommerceIdentifierSchema,
  CommerceGetOrdersInputSchema,
  CommerceGetOrdersOutputSchema,
  CommerceAppCapabilitiesSchema,
  CommerceGetAppConfigsOutputSchema,
  CommerceResultSchema,
  CommerceCancelOrderInputSchema,
  CommerceReturnOrderInputSchema,
  CommerceAcceptReturnOrderInputSchema,
  CommerceExchangeOrderInputSchema,
  CommerceGetExchangeableItemsInputSchema,
  CommerceGetExchangeableItemsOutputSchema,
  CommerceExchangeableItemSchema,
  CommerceExchangeableVariantSchema,
  CommerceVariantOptionSchema,
  CommerceChangeShippingAddressInputSchema,
  CommerceCreateOrderItemSchema,
  CommerceCreateOrderOrdererSchema,
  CommerceCreateOrderReceiverSchema,
  CommerceCreateOrderPaymentSchema,
  CommerceCreateOrderInputSchema,
  CommerceCreatedOrderSchema,
  CommerceCreateOrderOutputSchema,
  CommerceProductVariantSchema,
  CommerceProductSchema,
  CommerceGetProductsInputSchema,
  CommerceSearchProductImageSchema,
  CommerceSearchProductOptionSchema,
  CommerceSearchProductVariantSchema,
  CommerceSearchProductSchema,
  CommerceSearchProductInputSchema,
  CommerceSearchProductOutputSchema,
  CommerceGetProductsOutputSchema,
} from "../../extensions/commerce.js";

type GeneratedFile = "common" | "extension";

interface Contract {
  name: string;
  schema: z.ZodType;
  generatedFile: GeneratedFile;
  protoInterface: string;
  allowMissingProtoKeys?: string[];
}

const contracts: Contract[] = [
  contract(
    "IssueSubscriptionStartInput",
    IssueSubscriptionStartInputSchema,
    "extension",
    "IssueSubscriptionStartInput"
  ),
  contract(
    "IssueSubscriptionStartOutput",
    IssueSubscriptionStartOutputSchema,
    "extension",
    "IssueSubscriptionStartOutput"
  ),
  contract(
    "IssueSubscriptionStopInput",
    IssueSubscriptionStopInputSchema,
    "extension",
    "IssueSubscriptionStopInput"
  ),
  contract(
    "IssueSubscriptionStopOutput",
    IssueSubscriptionStopOutputSchema,
    "extension",
    "IssueSubscriptionStopOutput"
  ),
  contract("ExternalIssue", ExternalIssueSchema, "extension", "ExternalIssue"),
  contract("IssueActor", IssueActorSchema, "extension", "IssueActor"),
  contract("IssueTag", IssueTagSchema, "extension", "IssueTag"),
  contract("IssuePriority", IssuePrioritySchema, "extension", "IssuePriority"),
  contract("IssueProviderState", IssueProviderStateSchema, "extension", "IssueProviderState"),
  contract("IssueError", IssueErrorSchema, "extension", "IssueError"),
  contract(
    "IssueCreateCommentInput",
    IssueCreateCommentInputSchema,
    "extension",
    "IssueCreateCommentInput"
  ),
  contract(
    "IssueCreateCommentOutput",
    IssueCreateCommentOutputSchema,
    "extension",
    "IssueCreateCommentOutput"
  ),
  contract("IssueCreateChoice", IssueCreateChoiceSchema, "extension", "IssueCreateChoice"),
  contract(
    "IssueCreateFieldValue",
    IssueCreateFieldValueSchema,
    "extension",
    "IssueCreateFieldValue"
  ),
  contract("IssueCreateFormField", IssueCreateFormFieldSchema, "extension", "IssueCreateFormField"),
  contract("IssueCreateValues", IssueCreateValuesSchema, "extension", "IssueCreateValues"),
  contract(
    "IssueCreateSelectedValues",
    IssueCreateSelectedValuesSchema,
    "extension",
    "IssueCreateSelectedValues"
  ),
  contract(
    "IssueCreateSchemaPage",
    IssueCreateSchemaPageSchema,
    "extension",
    "IssueCreateSchemaPage"
  ),
  contract(
    "IssueGetCreateSchemaInput",
    IssueGetCreateSchemaInputSchema,
    "extension",
    "IssueGetCreateSchemaInput"
  ),
  contract(
    "IssueGetCreateSchemaOutput",
    IssueGetCreateSchemaOutputSchema,
    "extension",
    "IssueGetCreateSchemaOutput"
  ),
  contract(
    "IssueCreateIssueInput",
    IssueCreateIssueInputSchema,
    "extension",
    "IssueCreateIssueInput"
  ),
  contract(
    "IssueCreateIssueOutput",
    IssueCreateIssueOutputSchema,
    "extension",
    "IssueCreateIssueOutput"
  ),
  contract("IssueUpdateFormField", IssueUpdateFormFieldSchema, "extension", "IssueUpdateFormField"),
  contract(
    "IssueUpdateFieldPatch",
    IssueUpdateFieldPatchSchema,
    "extension",
    "IssueUpdateFieldPatch"
  ),
  contract(
    "IssueGetUpdateSchemaInput",
    IssueGetUpdateSchemaInputSchema,
    "extension",
    "IssueGetUpdateSchemaInput"
  ),
  contract(
    "IssueGetUpdateSchemaOutput",
    IssueGetUpdateSchemaOutputSchema,
    "extension",
    "IssueGetUpdateSchemaOutput"
  ),
  contract(
    "IssueUpdateIssueInput",
    IssueUpdateIssueInputSchema,
    "extension",
    "IssueUpdateIssueInput"
  ),
  contract(
    "IssueUpdateIssueOutput",
    IssueUpdateIssueOutputSchema,
    "extension",
    "IssueUpdateIssueOutput"
  ),
  contract("IssueFieldError", IssueFieldErrorSchema, "extension", "IssueFieldError"),
  contract("IssueRecovery", IssueRecoverySchema, "extension", "IssueRecovery"),

  contract("IssueTransitionInput", IssueTransitionInputSchema, "extension", "IssueTransitionInput"),
  contract("IssueTransition", IssueTransitionSchema, "extension", "IssueTransition"),
  contract(
    "IssueSearchIssuesInput",
    IssueSearchIssuesInputSchema,
    "extension",
    "IssueSearchIssuesInput"
  ),
  contract(
    "IssueSearchIssuesOutput",
    IssueSearchIssuesOutputSchema,
    "extension",
    "IssueSearchIssuesOutput"
  ),
  contract("IssueGetIssueInput", IssueGetIssueInputSchema, "extension", "IssueGetIssueInput"),
  contract("IssueGetIssueOutput", IssueGetIssueOutputSchema, "extension", "IssueGetIssueOutput"),
  contract("IssueGetIssuesInput", IssueGetIssuesInputSchema, "extension", "IssueGetIssuesInput"),
  contract("IssueGetIssuesOutput", IssueGetIssuesOutputSchema, "extension", "IssueGetIssuesOutput"),
  contract(
    "IssueGetIssueTransitionsInput",
    IssueGetIssueTransitionsInputSchema,
    "extension",
    "IssueGetIssueTransitionsInput"
  ),
  contract(
    "IssueGetIssueTransitionsOutput",
    IssueGetIssueTransitionsOutputSchema,
    "extension",
    "IssueGetIssueTransitionsOutput"
  ),
  contract(
    "IssueExecuteIssueTransitionInput",
    IssueExecuteIssueTransitionInputSchema,
    "extension",
    "IssueExecuteIssueTransitionInput"
  ),
  contract(
    "IssueExecuteIssueTransitionOutput",
    IssueExecuteIssueTransitionOutputSchema,
    "extension",
    "IssueExecuteIssueTransitionOutput"
  ),

  contract("ApiKeyField", ApiKeyFieldSchema, "extension", "ApiKeyField"),
  contract(
    "GetAuthConfigOutput",
    GetAuthConfigOutputSchema,
    "extension",
    "ApiKeyGetAuthConfigOutput"
  ),
  contract(
    "ValidateCredentialsOutput",
    ValidateCredentialsOutputSchema,
    "extension",
    "ApiKeyValidateCredentialsOutput"
  ),

  contract("ConfigCondition", ConfigConditionSchema, "extension", "ConfigCondition"),
  contract("LocalizedConfigText", LocalizedConfigTextSchema, "extension", "ConfigLocalizedText"),
  contract("ConfigChoice", ConfigChoiceSchema, "extension", "ConfigChoice"),
  contract("ConfigInlineLink", ConfigInlineLinkSchema, "extension", "ConfigInlineLink"),
  contract(
    "ConfigValidationNotice",
    ConfigValidationNoticeSchema,
    "extension",
    "ConfigValidationNotice"
  ),
  contract("ConfigHooks", ConfigHooksSchema, "extension", "ConfigHooks"),
  contract(
    "ConfigOAuthAdditionalParam",
    ConfigOAuthAdditionalParamSchema,
    "extension",
    "ConfigOAuthAdditionalParam"
  ),
  contract(
    "ConfigOAuthClientCredentials",
    ConfigOAuthClientCredentialsSchema,
    "extension",
    "ConfigOAuthClientCredentials"
  ),
  contract("ConfigOAuth", ConfigOAuthSchema, "extension", "ConfigOAuth"),
  contract("ConfigChoicesSource", ConfigChoicesSourceSchema, "extension", "ConfigChoicesSource"),
  contract(
    "ConfigDraftResolutionParams",
    ConfigDraftResolutionParamsSchema,
    "extension",
    "ConfigDraftResolutionParams"
  ),
  contract(
    "ConfigResolvedValueTarget",
    ConfigResolvedValueTargetSchema,
    "extension",
    "ConfigResolvedValueTarget"
  ),
  contract("ConfigField", ConfigFieldSchema, "extension", "ConfigField"),
  contract("ConfigBlock", ConfigBlockSchema, "extension", "ConfigBlock"),
  contract(
    "GetConfigSchemaOutput",
    GetConfigSchemaOutputSchema,
    "extension",
    "ConfigGetConfigSchemaOutput"
  ),
  contract(
    "ConfigValidationError",
    ConfigValidationErrorSchema,
    "extension",
    "ConfigValidationError"
  ),
  contract(
    "ValidateStoredConfigOutput",
    ValidateStoredConfigOutputSchema,
    "extension",
    "ConfigValidateStoredConfigOutput"
  ),
  contract(
    "ConfigDraftResolutionOutput",
    ConfigDraftResolutionOutputSchema,
    "extension",
    "ConfigDraftResolutionOutput"
  ),

  contract(
    "OAuthProviderLocalizedText",
    OAuthProviderLocalizedTextSchema,
    "extension",
    "OAuthProviderLocalizedText"
  ),
  // The JSON projection folds this additive binary field into additionalParams.
  // Its value shape is checked below; runtime projection is covered in Go OAuth tests.
  contract("OAuthConfigBinding", OAuthConfigBindingSchema, "extension", "OAuthConfigBinding"),
  contract(
    "OAuthConnectionConfig",
    OAuthConnectionConfigSchema,
    "extension",
    "OAuthConnectionConfig"
  ),
  contract("OAuthConfigTarget", OAuthConfigTargetSchema, "extension", "OAuthConfigTarget"),
  contract(
    "OAuthResolveAuthConfigInput",
    ResolveAuthConfigInputSchema,
    "extension",
    "OAuthResolveAuthConfigInput"
  ),
  contract(
    "OAuthResolveAuthConfigOutput",
    ResolveAuthConfigOutputSchema,
    "extension",
    "OAuthResolveAuthConfigOutput"
  ),
  contract("OAuthProvider", OAuthProviderSchema, "extension", "OAuthProvider", [
    "scopedAdditionalParams",
  ]),
  contract(
    "OAuthScopedParamValue",
    OAuthScopedParamValueSchema,
    "extension",
    "OAuthScopedParamValue"
  ),
  contract(
    "OAuthAuthorizationRequestMapping",
    OAuthAuthorizationRequestMappingSchema,
    "extension",
    "OAuthAuthorizationRequestMapping"
  ),
  contract(
    "OAuthTokenRequestMapping",
    OAuthTokenRequestMappingSchema,
    "extension",
    "OAuthTokenRequestMapping"
  ),
  contract(
    "OAuthTokenResponseMapping",
    OAuthTokenResponseMappingSchema,
    "extension",
    "OAuthTokenResponseMapping"
  ),
  contract("OAuthConfig", OAuthConfigSchema, "extension", "OAuthConfig"),
  contract(
    "CredentialValidationInput",
    CredentialValidationInputSchema,
    "extension",
    "OAuthCredentialValidationInput"
  ),
  contract(
    "CredentialValidationResult",
    CredentialValidationResultSchema,
    "extension",
    "OAuthCredentialValidationResult"
  ),

  contract("Calendar", CalendarSchema, "extension", "Calendar"),
  contract("EventType", EventTypeSchema, "extension", "CalendarEventType"),
  contract("TimeSlot", TimeSlotSchema, "extension", "CalendarTimeSlot"),
  contract("Attendee", AttendeeSchema, "extension", "CalendarAttendee"),
  contract("Booking", BookingSchema, "extension", "CalendarBooking"),

  contract("CommandNameI18n", CommandNameI18nSchema, "extension", "CommandNameI18n"),
  contract("CommandNameDescI18n", CommandNameDescI18nSchema, "extension", "CommandNameDescI18n"),
  contract("CommandParamDefI18n", CommandParamDefI18nSchema, "extension", "CommandParamDefI18n"),
  contract("CommandChoice", CommandChoiceSchema, "extension", "CommandChoice"),
  contract(
    "CommandParamDefinition",
    CommandParamDefinitionSchema,
    "extension",
    "CommandParamDefinition"
  ),
  contract("CommandConfig", CommandConfigSchema, "extension", "CommandConfig"),
  contract("GetCommandsOutput", GetCommandsOutputSchema, "extension", "CommandGetCommandsOutput"),
  contract("CommandResult", CommandResultSchema, "extension", "CommandResult"),

  contract("WidgetNameDescI18n", NameDescI18nSchema, "extension", "WidgetNameDescI18n"),
  contract("WidgetConfig", WidgetConfigSchema, "extension", "WidgetConfig"),
  contract("GetWidgetsOutput", GetWidgetsOutputSchema, "extension", "WidgetGetWidgetsOutput"),
  contract("WidgetActionResult", WidgetActionResultSchema, "extension", "WidgetActionResult"),

  contract("CustomTabNameI18n", CustomTabNameI18nSchema, "extension", "CustomTabNameI18n"),
  contract("CustomTabConfig", CustomTabConfigSchema, "extension", "CustomTabConfig"),
  contract(
    "GetCustomTabsOutput",
    GetCustomTabsOutputSchema,
    "extension",
    "CustomTabGetCustomTabsOutput"
  ),
  contract(
    "CustomTabActionResult",
    CustomTabActionResultSchema,
    "extension",
    "CustomTabActionResult"
  ),

  contract("WebhookResponse", WebhookResponseSchema, "extension", "HookWebhookResponse"),
  contract("WebhookConfig", WebhookConfigSchema, "extension", "HookWebhookConfig"),
  contract("WebhookBodyRef", WebhookBodyRefSchema, "extension", "HookWebhookBodyRef"),
  contract("HookConfig", HookConfigSchema, "extension", "HookConfig"),
  contract("OAuthFlowHookInput", OAuthFlowHookInputSchema, "extension", "OAuthFlowHookInput"),
  contract("OAuthStepDisplay", OAuthStepDisplaySchema, "extension", "OAuthStepDisplay"),
  contract(
    "OAuthStepLocalizedText",
    OAuthStepLocalizedTextSchema,
    "extension",
    "OAuthStepLocalizedText"
  ),
  contract("OAuthFlowStep", OAuthFlowStepSchema, "extension", "OAuthFlowStep"),
  contract("OAuthFlowHookResult", OAuthFlowHookResultSchema, "extension", "OAuthFlowHookResult"),
  contract("ConfigActionResult", ConfigActionResultSchema, "extension", "ConfigActionResult"),
  contract("ConfigActionRedirect", ConfigActionRedirectSchema, "extension", "ConfigActionRedirect"),
  contract("GetHooksOutput", GetHooksOutputSchema, "extension", "HookGetHooksOutput"),
  contract(
    "UserChatOpenedHookInput",
    UserChatOpenedHookInputSchema,
    "extension",
    "HookUserChatOpenedInput"
  ),
  contract(
    "UserChatOpenedHookResult",
    UserChatOpenedHookResultSchema,
    "extension",
    "HookUserChatOpenedResult"
  ),
  contract(
    "TeamChatMessageCreatedHookInput",
    TeamChatMessageCreatedHookInputSchema,
    "extension",
    "HookTeamChatMessageCreatedInput"
  ),
  contract(
    "TeamChatMessageCreatedHookResult",
    TeamChatMessageCreatedHookResultSchema,
    "extension",
    "HookTeamChatMessageCreatedResult"
  ),

  contract("PollingPoller", PollingPollerSchema, "extension", "PollingPoller"),
  contract("GetPollersOutput", GetPollersOutputSchema, "extension", "PollingGetPollersOutput"),
  contract(
    "GetPollingTargetChannelsInput",
    GetPollingTargetChannelsInputSchema,
    "extension",
    "PollingGetTargetChannelsInput"
  ),
  contract(
    "GetPollingTargetChannelsOutput",
    GetPollingTargetChannelsOutputSchema,
    "extension",
    "PollingGetTargetChannelsOutput"
  ),
  contract("PollingManagerTarget", PollingManagerTargetSchema, "extension", "PollingManagerTarget"),
  contract(
    "GetPollingTargetManagersInput",
    GetPollingTargetManagersInputSchema,
    "extension",
    "PollingGetTargetManagersInput"
  ),
  contract(
    "GetPollingTargetManagersOutput",
    GetPollingTargetManagersOutputSchema,
    "extension",
    "PollingGetTargetManagersOutput"
  ),

  contract(
    "GetSuggestionTriggersInput",
    GetSuggestionTriggersInputSchema,
    "extension",
    "SuggestionGetTriggersInput"
  ),
  contract("SuggestionTriggers", SuggestionTriggersSchema, "extension", "SuggestionTriggers"),
  contract(
    "GetSuggestionTriggersOutput",
    GetSuggestionTriggersOutputSchema,
    "extension",
    "SuggestionGetTriggersOutput"
  ),

  contract("MailRelayHeader", MailRelayHeaderSchema, "extension", "MailRelayHeader"),
  contract(
    "MailRelayCommonHeaders",
    MailRelayCommonHeadersSchema,
    "extension",
    "MailRelayCommonHeaders"
  ),
  contract("MailRelayMail", MailRelayMailSchema, "extension", "MailRelayMail"),
  contract("MailRelayReceipt", MailRelayReceiptSchema, "extension", "MailRelayReceipt"),
  contract(
    "MailRelayInboundInput",
    MailRelayInboundInputSchema,
    "extension",
    "MailRelayInboundInput"
  ),
  contract(
    "MailRelayInboundOutput",
    MailRelayInboundOutputSchema,
    "extension",
    "MailRelayInboundOutput"
  ),

  contract("StoreProfileImage", StoreProfileImageSchema, "extension", "StoreProfileImage"),
  contract("StoreProfileIntro", StoreProfileIntroSchema, "extension", "StoreProfileIntro"),
  contract("StoreFaq", StoreFaqSchema, "extension", "StoreFaq"),
  contract(
    "StoreProfileLocalizedContent",
    StoreProfileLocalizedContentSchema,
    "extension",
    "StoreProfileLocalizedContent"
  ),
  contract(
    "StoreProfileMetadata",
    StoreProfileMetadataSchema,
    "extension",
    "StoreGetProfileOutput"
  ),
  contract("GetStoreProfileInput", GetStoreProfileInputSchema, "extension", "StoreGetProfileInput"),

  contract("DataSourceCatalog", DataSourceCatalogSchema, "extension", "DataSourceCatalog"),
  contract(
    "DataSourceManagerPermission",
    DataSourceManagerPermissionSchema,
    "extension",
    "DataSourceManagerPermission"
  ),
  contract("DataSourceTable", DataSourceTableSchema, "extension", "DataSourceTable"),
  contract("DataSourceColumn", DataSourceColumnSchema, "extension", "DataSourceColumn"),
  contract(
    "DataSourceTableDefinition",
    DataSourceTableDefinitionSchema,
    "extension",
    "DataSourceTableDefinition"
  ),
  contract(
    "DataSourceTableListing",
    DataSourceTableListingSchema,
    "extension",
    "DataSourceTableListing"
  ),
  contract(
    "ListCatalogsInput",
    ListCatalogsInputSchema,
    "extension",
    "DataSourceListCatalogsInput"
  ),
  contract(
    "ListCatalogsOutput",
    ListCatalogsOutputSchema,
    "extension",
    "DataSourceListCatalogsOutput"
  ),
  contract("ListTablesInput", ListTablesInputSchema, "extension", "DataSourceListTablesInput"),
  contract("ListTablesOutput", ListTablesOutputSchema, "extension", "DataSourceListTablesOutput"),
  contract(
    "DescribeTableInput",
    DescribeTableInputSchema,
    "extension",
    "DataSourceDescribeTableInput"
  ),
  contract(
    "DescribeTableOutput",
    DescribeTableOutputSchema,
    "extension",
    "DataSourceDescribeTableOutput"
  ),
  contract(
    "DataSourceQueryTableAccess",
    DataSourceQueryTableAccessSchema,
    "extension",
    "DataSourceQueryTableAccess"
  ),
  contract(
    "AuthorizeQueryInput",
    AuthorizeQueryInputSchema,
    "extension",
    "DataSourceAuthorizeQueryInput"
  ),
  contract(
    "DataSourceQueryFilter",
    DataSourceQueryFilterSchema,
    "extension",
    "DataSourceQueryFilter"
  ),
  contract(
    "AuthorizeQueryOutput",
    AuthorizeQueryOutputSchema,
    "extension",
    "DataSourceAuthorizeQueryOutput"
  ),

  contract("Address", AddressSchema, "extension", "OrderAddress"),
  contract("BankAccount", BankAccountSchema, "extension", "OrderBankAccount"),
  contract("DefectInfo", DefectInfoSchema, "extension", "OrderDefectInfo"),
  contract("ClaimReason", ClaimReasonSchema, "extension", "OrderClaimReason"),
  contract("Claimability", ClaimabilitySchema, "extension", "OrderClaimability"),
  contract("Claim", ClaimSchema, "extension", "OrderClaim"),
  contract("OrderItem", OrderItemSchema, "extension", "OrderItem"),
  contract("OrderClaimItem", OrderClaimItemSchema, "extension", "OrderClaimItem"),
  contract("OrderExchangeItem", OrderExchangeItemSchema, "extension", "OrderExchangeItem"),
  contract("Payment", PaymentSchema, "extension", "OrderPayment"),
  contract("TaxLine", TaxLineSchema, "extension", "OrderTaxLine"),
  contract("OrderAttribute", OrderAttributeSchema, "extension", "OrderAttribute"),
  contract("ShippingLine", ShippingLineSchema, "extension", "OrderShippingLine"),
  contract("Transaction", TransactionSchema, "extension", "OrderTransaction"),
  contract("Metafield", MetafieldSchema, "extension", "OrderMetafield"),
  contract("Fulfillment", FulfillmentSchema, "extension", "OrderFulfillment"),
  contract("FulfillmentItem", FulfillmentItemSchema, "extension", "OrderFulfillmentItem"),
  contract("Order", OrderSchema, "extension", "Order"),
  contract("FieldConfig", FieldConfigSchema, "extension", "OrderFieldConfig"),
  contract("OperationOptions", OperationOptionsSchema, "extension", "OrderOperationOptions"),
  contract("AppCapabilities", AppCapabilitiesSchema, "extension", "OrderAppCapabilities"),

  contract("Buyer", BuyerSchema, "extension", "Buyer"),
  contract("CommerceOrderItem", CommerceOrderItemSchema, "extension", "CommerceOrderItem"),
  contract(
    "CommerceOrderBundleItem",
    CommerceOrderBundleItemSchema,
    "extension",
    "CommerceOrderBundleItem"
  ),
  contract(
    "CommerceOrderClaimability",
    CommerceOrderClaimabilitySchema,
    "extension",
    "CommerceOrderClaimability"
  ),
  contract("CommerceOrder", CommerceOrderSchema, "extension", "CommerceOrder"),
  contract("CommerceIdentifier", CommerceIdentifierSchema, "extension", "CommerceIdentifier"),
  contract(
    "CommerceGetOrdersInput",
    CommerceGetOrdersInputSchema,
    "extension",
    "CommerceGetOrdersInput"
  ),
  contract(
    "CommerceGetOrdersOutput",
    CommerceGetOrdersOutputSchema,
    "extension",
    "CommerceGetOrdersOutput"
  ),
  contract(
    "CommerceAppCapabilities",
    CommerceAppCapabilitiesSchema,
    "extension",
    "CommerceAppCapabilities"
  ),
  contract(
    "CommerceGetAppConfigsOutput",
    CommerceGetAppConfigsOutputSchema,
    "extension",
    "CommerceGetAppConfigsOutput"
  ),
  contract("CommerceActionResult", CommerceResultSchema, "extension", "CommerceActionResult"),
  contract(
    "CommerceCancelOrderInput",
    CommerceCancelOrderInputSchema,
    "extension",
    "CommerceCancelOrderInput"
  ),
  contract(
    "CommerceReturnOrderInput",
    CommerceReturnOrderInputSchema,
    "extension",
    "CommerceReturnOrderInput"
  ),
  contract(
    "CommerceAcceptReturnOrderInput",
    CommerceAcceptReturnOrderInputSchema,
    "extension",
    "CommerceAcceptReturnOrderInput"
  ),
  contract(
    "CommerceExchangeOrderInput",
    CommerceExchangeOrderInputSchema,
    "extension",
    "CommerceExchangeOrderInput"
  ),
  contract(
    "CommerceGetExchangeableItemsInput",
    CommerceGetExchangeableItemsInputSchema,
    "extension",
    "CommerceGetExchangeableItemsInput"
  ),
  contract(
    "CommerceGetExchangeableItemsOutput",
    CommerceGetExchangeableItemsOutputSchema,
    "extension",
    "CommerceGetExchangeableItemsOutput"
  ),
  contract(
    "CommerceExchangeableItem",
    CommerceExchangeableItemSchema,
    "extension",
    "CommerceExchangeableItem"
  ),
  contract(
    "CommerceExchangeableVariant",
    CommerceExchangeableVariantSchema,
    "extension",
    "CommerceExchangeableVariant"
  ),
  contract(
    "CommerceVariantOption",
    CommerceVariantOptionSchema,
    "extension",
    "CommerceVariantOption"
  ),
  contract(
    "CommerceChangeShippingAddressInput",
    CommerceChangeShippingAddressInputSchema,
    "extension",
    "CommerceChangeShippingAddressInput"
  ),
  contract(
    "CommerceCreateOrderItem",
    CommerceCreateOrderItemSchema,
    "extension",
    "CommerceCreateOrderItem"
  ),
  contract(
    "CommerceCreateOrderOrderer",
    CommerceCreateOrderOrdererSchema,
    "extension",
    "CommerceCreateOrderOrderer"
  ),
  contract(
    "CommerceCreateOrderReceiver",
    CommerceCreateOrderReceiverSchema,
    "extension",
    "CommerceCreateOrderReceiver"
  ),
  contract(
    "CommerceCreateOrderPayment",
    CommerceCreateOrderPaymentSchema,
    "extension",
    "CommerceCreateOrderPayment"
  ),
  contract(
    "CommerceCreateOrderInput",
    CommerceCreateOrderInputSchema,
    "extension",
    "CommerceCreateOrderInput"
  ),
  contract("CommerceCreatedOrder", CommerceCreatedOrderSchema, "extension", "CommerceCreatedOrder"),
  contract(
    "CommerceCreateOrderOutput",
    CommerceCreateOrderOutputSchema,
    "extension",
    "CommerceCreateOrderOutput"
  ),
  contract(
    "CommerceProductVariant",
    CommerceProductVariantSchema,
    "extension",
    "CommerceProductVariant"
  ),
  contract("CommerceProduct", CommerceProductSchema, "extension", "CommerceProduct"),
  contract(
    "CommerceGetProductsInput",
    CommerceGetProductsInputSchema,
    "extension",
    "CommerceGetProductsInput"
  ),
  contract(
    "CommerceGetProductsOutput",
    CommerceGetProductsOutputSchema,
    "extension",
    "CommerceGetProductsOutput"
  ),
  contract(
    "CommerceSearchProductImage",
    CommerceSearchProductImageSchema,
    "extension",
    "CommerceSearchProductImage"
  ),
  contract(
    "CommerceSearchProductOption",
    CommerceSearchProductOptionSchema,
    "extension",
    "CommerceSearchProductOption"
  ),
  contract(
    "CommerceSearchProductVariant",
    CommerceSearchProductVariantSchema,
    "extension",
    "CommerceSearchProductVariant"
  ),
  contract(
    "CommerceSearchProduct",
    CommerceSearchProductSchema,
    "extension",
    "CommerceSearchProduct"
  ),
  contract(
    "CommerceSearchProductInput",
    CommerceSearchProductInputSchema,
    "extension",
    "CommerceSearchProductInput"
  ),
  contract(
    "CommerceSearchProductOutput",
    CommerceSearchProductOutputSchema,
    "extension",
    "CommerceSearchProductOutput"
  ),
  contract("WmsShippingInfo", WmsShippingInfoSchema, "extension", "WmsShippingInfo"),
  contract("WmsDelivery", WmsDeliverySchema, "extension", "WmsDelivery"),
  contract("WmsOrderItem", WmsOrderItemSchema, "extension", "WmsOrderItem"),
  contract("WmsOrder", WmsOrderSchema, "extension", "WmsOrder"),
  contract("WmsDeliveryV2", WmsDeliveryV2Schema, "extension", "WmsDeliveryV2"),
  contract("WmsOrderItemV2", WmsOrderItemV2Schema, "extension", "WmsOrderItemV2"),
  contract("WmsOrderV2", WmsOrderV2Schema, "extension", "WmsOrderV2"),
  contract("WmsIdentifier", WmsIdentifierSchema, "extension", "WmsIdentifier"),
  contract(
    "WmsOrderGetOrdersInput",
    WmsOrderGetOrdersInputSchema,
    "extension",
    "WmsOrderGetOrdersRequest"
  ),
  contract(
    "WmsOrderGetOrdersOutput",
    WmsOrderGetOrdersOutputSchema,
    "extension",
    "WmsOrderGetOrdersResult"
  ),
  contract("WmsOrderActionInput", WmsOrderActionInputSchema, "extension", "WmsOrderActionRequest"),
  contract("WmsOrderClaimItem", WmsOrderClaimItemSchema, "extension", "WmsOrderClaimItem"),
  contract("WmsOrderCancelInput", WmsOrderCancelInputSchema, "extension", "WmsOrderCancelRequest"),
  contract("WmsOrderReturnInput", WmsOrderReturnInputSchema, "extension", "WmsOrderReturnRequest"),
  contract(
    "WmsOrderExchangeInput",
    WmsOrderExchangeInputSchema,
    "extension",
    "WmsOrderExchangeRequest"
  ),
  contract("WmsOrderActionOutput", WmsOrderActionOutputSchema, "extension", "WmsOrderActionResult"),
  contract(
    "WmsOrderChangeShippingAddressInput",
    WmsOrderChangeShippingAddressInputSchema,
    "extension",
    "WmsOrderChangeShippingAddressInput"
  ),
  contract(
    "WmsOrderGetExchangeableItemsInput",
    WmsOrderGetExchangeableItemsInputSchema,
    "extension",
    "WmsOrderGetExchangeableItemsRequest"
  ),
  contract(
    "WmsOrderGetExchangeableItemsOutput",
    WmsOrderGetExchangeableItemsOutputSchema,
    "extension",
    "WmsOrderGetExchangeableItemsResult"
  ),
  contract("WmsExchangeableItem", WmsExchangeableItemSchema, "extension", "WmsExchangeableItem"),
  contract(
    "WmsExchangeableVariant",
    WmsExchangeableVariantSchema,
    "extension",
    "WmsExchangeableVariant"
  ),
  contract("WmsVariantOption", WmsVariantOptionSchema, "extension", "WmsVariantOption"),
  contract(
    "WmsGetAppConfigsInput",
    WmsGetAppConfigsInputSchema,
    "extension",
    "WmsGetAppConfigsInput"
  ),
  contract(
    "WmsGetAppConfigsOutput",
    WmsGetAppConfigsOutputSchema,
    "extension",
    "WmsGetAppConfigsOutput"
  ),
  contract("WmsAppCapabilities", WmsAppCapabilitiesSchema, "extension", "WmsAppCapabilities"),
  contract("WmsOperationOptions", WmsOperationOptionsSchema, "extension", "WmsOperationOptions"),
  contract("GetWmsOrdersInput", GetWmsOrdersInputSchema, "extension", "WmsGetOrdersRequest"),
  contract("GetWmsOrdersOutput", GetWmsOrdersOutputSchema, "extension", "WmsGetOrdersResult"),
  contract("GetWmsOrderInput", GetWmsOrderInputSchema, "extension", "WmsGetOrderRequest"),
  contract("GetWmsOrderOutput", GetWmsOrderOutputSchema, "extension", "WmsGetOrderResult"),
  contract("GetWmsShopIdInput", GetWmsShopIdInputSchema, "extension", "WmsGetShopIDRequest"),
  contract("GetWmsShopIdOutput", GetWmsShopIdOutputSchema, "extension", "WmsGetShopIDResult"),
  contract(
    "GetWmsSupportedCommercesInput",
    GetWmsSupportedCommercesInputSchema,
    "extension",
    "WmsGetSupportedCommercesRequest"
  ),
  contract(
    "GetWmsSupportedCommercesOutput",
    GetWmsSupportedCommercesOutputSchema,
    "extension",
    "WmsGetSupportedCommercesResult"
  ),
  contract("CancelWmsOrderInput", CancelWmsOrderInputSchema, "extension", "WmsOrderStateRequest", [
    "memo",
  ]),
  contract("ReturnWmsOrderInput", ReturnWmsOrderInputSchema, "extension", "WmsOrderStateRequest"),
  contract(
    "ExchangeWmsOrderInput",
    ExchangeWmsOrderInputSchema,
    "extension",
    "WmsOrderStateRequest"
  ),
  contract(
    "ChangeWmsShippingAddressInput",
    ChangeWmsShippingAddressInputSchema,
    "extension",
    "WmsChangeShippingAddressRequest"
  ),
  contract(
    "RestoreWmsOrderInput",
    RestoreWmsOrderInputSchema,
    "extension",
    "WmsRestoreOrderRequest"
  ),
  contract("WmsSuccessOutput", WmsSuccessOutputSchema, "extension", "WmsSuccessResult"),

  contract("MessagingAlf", MessagingAlfSchema, "common", "Alf"),
  contract("MessagingMeet", MessagingMeetSchema, "common", "Meet"),
  contract("MessagingMessageFile", MessagingMessageFileSchema, "common", "MessageFile"),
  contract("MessagingMessageThread", MessagingMessageThreadSchema, "common", "MessageThread"),
  contract("MessagingMessageButton", MessagingMessageButtonSchema, "common", "MessageButton"),
  contract("MessagingCustomPayload", MessagingCustomPayloadSchema, "common", "CustomPayload"),
  contract("MessagingMessage", MessagingMessageSchema, "common", "ChannelMessage"),
  contract("MessagingPrebuiltMessage", MessagingPrebuiltMessageSchema, "common", "PrebuiltMessage"),
  contract("MessagingUserChat", MessagingUserChatSchema, "common", "ChannelUserChat"),
  contract("MessagingUser", MessagingUserSchema, "common", "ChannelUser"),
  contract("MessagingContact", MessagingContactSchema, "common", "ChannelContact"),
  contract("MessagingWamResult", MessagingWamResultSchema, "common", "WamResult"),
  contract(
    "MessagingUnavailableReason",
    MessagingUnavailableReasonSchema,
    "common",
    "UnavailableReason"
  ),
  contract(
    "MessagingWritingTypeState",
    MessagingWritingTypeStateSchema,
    "common",
    "WritingTypeState"
  ),
  contract("MessagingWritingTypeMap", MessagingWritingTypeMapSchema, "common", "WritingTypeMap"),
  contract("MessagingMediumProfile", MessagingMediumProfileSchema, "common", "MediumProfile"),
  contract(
    "OnMediumMessageCreatedInput",
    OnMediumMessageCreatedInputSchema,
    "extension",
    "MessagingOnMediumMessageCreatedInput"
  ),
  contract(
    "OnMediumMessageCreatedOutput",
    OnMediumMessageCreatedOutputSchema,
    "extension",
    "MessagingOnMediumMessageCreatedOutput"
  ),
  contract(
    "InboxOnMediumUserChatClosedInput",
    InboxOnMediumUserChatClosedInputSchema,
    "extension",
    "MessagingInboxOnMediumUserChatClosedInput"
  ),
  contract(
    "InboxOnMediumUserChatClosedOutput",
    InboxOnMediumUserChatClosedOutputSchema,
    "extension",
    "MessagingInboxOnMediumUserChatClosedOutput"
  ),
  contract(
    "InboxGetWritingTypesInput",
    InboxGetWritingTypesInputSchema,
    "extension",
    "MessagingInboxGetWritingTypesInput"
  ),
  contract(
    "InboxGetWritingTypesOutput",
    InboxGetWritingTypesOutputSchema,
    "extension",
    "MessagingInboxGetWritingTypesOutput"
  ),
  contract(
    "InboxGetCustomEditorWamInput",
    InboxGetCustomEditorWamInputSchema,
    "extension",
    "MessagingInboxGetCustomEditorWamInput"
  ),
  contract(
    "InboxGetMediumTopicSelectorWamInput",
    InboxGetMediumTopicSelectorWamInputSchema,
    "extension",
    "MessagingInboxGetMediumTopicSelectorWamInput"
  ),
  contract(
    "InboxGetMediumMessageErrorReasonInput",
    InboxGetMediumMessageErrorReasonInputSchema,
    "extension",
    "MessagingInboxGetMediumMessageErrorReasonInput"
  ),
  contract(
    "InboxGetMediumMessageErrorReasonOutput",
    InboxGetMediumMessageErrorReasonOutputSchema,
    "extension",
    "MessagingInboxGetMediumMessageErrorReasonOutput"
  ),
  contract(
    "InboxGetReplyModeInput",
    InboxGetReplyModeInputSchema,
    "extension",
    "MessagingInboxGetReplyModeInput"
  ),
  contract(
    "InboxGetReplyModeOutput",
    InboxGetReplyModeOutputSchema,
    "extension",
    "MessagingInboxGetReplyModeOutput"
  ),
  contract(
    "PrebuiltGetWritingTypesInput",
    PrebuiltGetWritingTypesInputSchema,
    "extension",
    "MessagingPrebuiltGetWritingTypesInput"
  ),
  contract(
    "PrebuiltGetWritingTypesOutput",
    PrebuiltGetWritingTypesOutputSchema,
    "extension",
    "MessagingPrebuiltGetWritingTypesOutput"
  ),
  contract(
    "PrebuiltValidateEntityInput",
    PrebuiltValidateEntityInputSchema,
    "extension",
    "MessagingPrebuiltValidateEntityInput"
  ),
  contract(
    "PrebuiltValidateEntityOutput",
    PrebuiltValidateEntityOutputSchema,
    "extension",
    "MessagingPrebuiltValidateEntityOutput"
  ),
  contract(
    "PrebuiltGetCustomEditorWamInput",
    PrebuiltGetCustomEditorWamInputSchema,
    "extension",
    "MessagingPrebuiltGetCustomEditorWamInput"
  ),
  contract(
    "PrebuiltGetMediumTopicBuilderSelectorWamInput",
    PrebuiltGetMediumTopicBuilderSelectorWamInputSchema,
    "extension",
    "MessagingPrebuiltGetMediumTopicBuilderSelectorWamInput"
  ),
  contract(
    "PrebuiltBuildMediumTopicsInput",
    PrebuiltBuildMediumTopicsInputSchema,
    "extension",
    "MessagingPrebuiltBuildMediumTopicsInput"
  ),
  contract(
    "PrebuiltBuildMediumTopicsOutput",
    PrebuiltBuildMediumTopicsOutputSchema,
    "extension",
    "MessagingPrebuiltBuildMediumTopicsOutput"
  ),
  contract(
    "PrebuiltGetDefaultOptionsInput",
    PrebuiltGetDefaultOptionsInputSchema,
    "extension",
    "MessagingPrebuiltGetDefaultOptionsInput"
  ),
  contract(
    "PrebuiltGetDefaultOptionsOutput",
    PrebuiltGetDefaultOptionsOutputSchema,
    "extension",
    "MessagingPrebuiltGetDefaultOptionsOutput"
  ),

  contract("MemoryDefinition", MemoryDefinitionSchema, "extension", "AlfTaskMemoryDefinition"),
  contract("WorkflowNode", WorkflowNodeSchema, "extension", "AlfTaskWorkflowNode"),
  contract("PredefinedTask", PredefinedTaskSchema, "extension", "AlfTaskPredefinedTask"),
  contract("GetAlfTasksInput", GetAlfTasksInputSchema, "extension", "AlfTaskGetTasksInput"),
  contract("GetAlfTasksResponse", GetAlfTasksResponseSchema, "extension", "AlfTaskGetTasksOutput"),
  contract("NotebookCell", NotebookCellSchema, "extension", "NotebookCell"),
  contract("NotebookLayoutColumn", NotebookLayoutColumnSchema, "extension", "NotebookLayoutColumn"),
  contract("NotebookLayoutRow", NotebookLayoutRowSchema, "extension", "NotebookLayoutRow"),
  contract("NotebookTab", NotebookTabSchema, "extension", "NotebookTab"),
  contract("NotebookPayload", NotebookPayloadSchema, "extension", "NotebookPayload"),
  contract("AppNotebook", AppNotebookSchema, "extension", "AppNotebook"),
  contract("GetNotebooksInput", GetNotebooksInputSchema, "extension", "NotebookGetNotebooksInput"),
  contract(
    "GetNotebooksResponse",
    GetNotebooksResponseSchema,
    "extension",
    "NotebookGetNotebooksOutput"
  ),
];

const __dirname = dirname(fileURLToPath(import.meta.url));
const generatedSources: Record<GeneratedFile, string> = {
  common: readFileSync(resolve(__dirname, "../../gen/channel/app/sdk/v1/common.ts"), "utf8"),
  extension: readFileSync(resolve(__dirname, "../../gen/channel/app/sdk/v1/extension.ts"), "utf8"),
};

describe("extension zod schemas and generated proto fields", () => {
  it.each(contracts)("$name declares only proto-owned fields", (entry) => {
    const zodKeys = schemaKeys(entry.schema);
    const protoKeys = generatedInterfaceKeys(
      generatedSources[entry.generatedFile],
      entry.protoInterface
    );
    const allowedMissing = new Set(entry.allowMissingProtoKeys ?? []);
    const unknownZodKeys = [...zodKeys].filter((key) => !protoKeys.has(key));
    const missingZodKeys = [...protoKeys].filter(
      (key) => !zodKeys.has(key) && !allowedMissing.has(key) && !schemaPassesThrough(entry.schema)
    );

    expect(unknownZodKeys, `${entry.name} has fields not declared by proto`).toEqual([]);
    expect(missingZodKeys, `${entry.name} strips proto fields`).toEqual([]);
  });
});

function contract(
  name: string,
  schema: z.ZodType,
  generatedFile: GeneratedFile,
  protoInterface: string,
  allowMissingProtoKeys?: string[]
): Contract {
  return { name, schema, generatedFile, protoInterface, allowMissingProtoKeys };
}

function generatedInterfaceKeys(source: string, interfaceName: string): Set<string> {
  const match = new RegExp(`export interface ${interfaceName} \\{([\\s\\S]*?)\\n\\}`).exec(source);
  if (!match) {
    throw new Error(`Missing generated proto interface: ${interfaceName}`);
  }

  const keys = new Set<string>();
  for (const propertyMatch of match[1].matchAll(
    /^\s+((?:"[^"]+")|(?:'[^']+')|[A-Za-z_$][\w$]*)\??\s*:/gm
  )) {
    const rawKey = propertyMatch[1];
    if (!rawKey) {
      continue;
    }
    keys.add(rawKey.replace(/^["']|["']$/g, ""));
  }
  return keys;
}

function schemaKeys(schema: z.ZodType): Set<string> {
  const unwrapped = unwrapSchema(schema);
  if (unwrapped instanceof z.ZodObject) {
    return new Set(Object.keys(unwrapped.shape));
  }
  if (unwrapped instanceof z.ZodDiscriminatedUnion) {
    return unionKeys(unwrapped.options);
  }
  if (unwrapped instanceof z.ZodUnion) {
    return unionKeys(unwrapped.options);
  }
  throw new Error(`Expected an object-like Zod schema, got ${unwrapped.type}`);
}

function unionKeys(options: readonly z.ZodType[]): Set<string> {
  const keys = new Set<string>();
  for (const option of options) {
    for (const key of schemaKeys(option)) {
      keys.add(key);
    }
  }
  return keys;
}

function schemaPassesThrough(schema: z.ZodType): boolean {
  const unwrapped = unwrapSchema(schema);
  if (unwrapped instanceof z.ZodObject) {
    return unwrapped.def.catchall instanceof z.ZodUnknown;
  }
  if (unwrapped instanceof z.ZodDiscriminatedUnion) {
    return unwrapped.options.some(schemaPassesThrough);
  }
  if (unwrapped instanceof z.ZodUnion) {
    return unwrapped.options.some(schemaPassesThrough);
  }
  return false;
}

function unwrapSchema(schema: z.ZodType): z.ZodType {
  let current = schema;
  while (
    current instanceof z.ZodPipe ||
    current instanceof z.ZodOptional ||
    current instanceof z.ZodNullable ||
    current instanceof z.ZodDefault
  ) {
    if (current instanceof z.ZodPipe) {
      current = current.in;
      continue;
    }
    current = current.unwrap();
  }
  return current;
}
