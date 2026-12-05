import "server-only";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);

// AUMID do Windows PowerShell: já vem registrado, então o toast aparece sem instalar nada.
const WINDOWS_APP_ID = "{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\\WindowsPowerShell\\v1.0\\powershell.exe";

// O texto chega por variáveis de ambiente e entra no XML como nó de texto, nunca interpolado no script.
const WINDOWS_SCRIPT = `
$ErrorActionPreference = 'Stop'
[Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null
$xml = [Windows.UI.Notifications.ToastNotificationManager]::GetTemplateContent([Windows.UI.Notifications.ToastTemplateType]::ToastText02)
$texts = $xml.GetElementsByTagName('text')
$texts.Item(0).AppendChild($xml.CreateTextNode($env:CHAVEIRO_TITLE)) | Out-Null
$texts.Item(1).AppendChild($xml.CreateTextNode($env:CHAVEIRO_BODY)) | Out-Null
$toast = [Windows.UI.Notifications.ToastNotification]::new($xml)
[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('${WINDOWS_APP_ID}').Show($toast)
`;

/** Notificação do sistema. O texto vai como argumento ou variável, nunca por um shell. */
export async function notify(title: string, body: string): Promise<void> {
  if (process.platform === "win32") {
    const encoded = Buffer.from(WINDOWS_SCRIPT, "utf16le").toString("base64");
    await run("powershell.exe", ["-NoProfile", "-NonInteractive", "-EncodedCommand", encoded], {
      timeout: 15_000,
      windowsHide: true,
      env: { ...process.env, CHAVEIRO_TITLE: title, CHAVEIRO_BODY: body },
    });
    return;
  }

  // O corpo aceita marcação: o que vem do GitHub precisa ser escapado.
  const safe = body.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
  await run("notify-send", ["--app-name=Chaveiro", "--icon=dialog-password", "--", title, safe], {
    timeout: 10_000,
  });
}
