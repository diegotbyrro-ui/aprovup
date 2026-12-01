/*
 * Extrai o código de uma reunião do Google Meet a partir
 * de um link (meet.google.com/abc-defg-hij), de um nome
 * de espaço (spaces/abc-defg-hij) ou do próprio código.
 *
 * Não chama nenhuma API do Google.
 */
export function extractGoogleMeetCode(
  value:
    string |
    null |
    undefined
) {

  const text =
    String(
      value ||
      ''
    )
      .trim();


  if (!text) {
    return '';
  }


  const match =
    text.match(
      /meet\.google\.com\/([a-z0-9-]+)/i
    );


  return match
    ? match[1]
        .toLowerCase()
    : text
        .replace(
          /^spaces\//,
          ''
        )
        .trim()
        .toLowerCase();
}
