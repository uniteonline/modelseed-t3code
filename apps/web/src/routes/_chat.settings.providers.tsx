import { createFileRoute } from "@tanstack/react-router";
import { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import { ProviderInstanceId } from "@t3tools/contracts/providerInstance";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import { useGT } from "gt-react";

import { ProviderSettingsPanel } from "../components/settings/ProviderSettingsPanel";
import {
  SettingsLoadingNotice,
  SettingsPageContainer,
  SettingsSection,
} from "../components/settings/settingsLayout";
import { useSettingsScope } from "../components/settings/SettingsScopeContext";
import { useEnvironmentProviders } from "../state/environments";

/* oxlint-disable t3code/no-untranslated-copy -- The Modelseed provider view only renders in the Russian edition. */
const modelseedProviderCopy = {
  description:
    "Codex и Claude Code используют ваш аккаунт Modelseed. Модели появляются в списке автоматически в зависимости от доступа аккаунта.",
  empty: "Нет доступных моделей.",
  loading: "Проверяем доступные модели…",
};

function ModelseedProviders({ environmentId }: { readonly environmentId: EnvironmentId }) {
  const providers = useEnvironmentProviders().get(environmentId) ?? [];
  return (
    <SettingsPageContainer>
      <SettingsSection id="modelseed" title="Modelseed">
        <p className="text-sm text-muted-foreground">{modelseedProviderCopy.description}</p>
        {providers.length === 0 ? (
          <p className="text-sm text-muted-foreground">{modelseedProviderCopy.empty}</p>
        ) : (
          <ul className="space-y-3">
            {providers.map((provider) => (
              <li key={provider.instanceId}>
                <p className="text-sm font-medium">{provider.displayName}</p>
                <p className="text-sm text-muted-foreground">
                  {provider.models.map((model) => model.name).join(", ") ||
                    provider.message ||
                    modelseedProviderCopy.loading}
                </p>
              </li>
            ))}
          </ul>
        )}
      </SettingsSection>
    </SettingsPageContainer>
  );
}
/* oxlint-enable t3code/no-untranslated-copy */

const decodeEnvironmentId = Schema.decodeUnknownOption(EnvironmentId);
const decodeProviderInstanceId = Schema.decodeUnknownOption(ProviderInstanceId);

function SettingsProvidersRoute() {
  const target = Route.useSearch();
  const { environment, scope, configPending } = useSettingsScope();
  const gt = useGT();
  if (!environment && configPending) {
    return (
      <SettingsPageContainer>
        <SettingsLoadingNotice />
      </SettingsPageContainer>
    );
  }
  if (!environment) {
    return (
      <p className="p-8 text-sm text-muted-foreground">
        {scope.kind === "environment"
          ? gt`Reconnect ${{ label: scope.label }} to set up its providers.`
          : gt`Connect an environment to set up its providers.`}
      </p>
    );
  }
  if (window.desktopBridge?.signOutModelseed) {
    return <ModelseedProviders environmentId={environment.environmentId} />;
  }
  return (
    <ProviderSettingsPanel
      environmentId={environment.environmentId}
      instanceId={target.instanceId}
      projectIds={
        scope.kind === "project" || scope.kind === "checkout"
          ? scope.members
              .filter((member) => member.environmentId === environment.environmentId)
              .map((member) => member.id)
          : []
      }
    />
  );
}

export const Route = createFileRoute("/_chat/settings/providers")({
  validateSearch: (
    raw: Record<string, unknown>,
  ): { environmentId?: EnvironmentId; instanceId?: ProviderInstanceId | undefined } => {
    const environmentId = Option.getOrUndefined(decodeEnvironmentId(raw.environmentId));
    return {
      ...(environmentId ? { environmentId } : {}),
      // An explicit undefined stops an invalid raw id from surviving the router's search merge.
      instanceId: Option.getOrUndefined(decodeProviderInstanceId(raw.instanceId)),
    };
  },
  component: SettingsProvidersRoute,
});
