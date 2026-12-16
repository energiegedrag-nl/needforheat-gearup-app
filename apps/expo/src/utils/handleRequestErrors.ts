export async function handleRequestErrors(response: Response) {
  if (!response.ok) {
    const responseClone = response.clone();
    let errors;

    // If json response contains "detail", throw that as an Error.
    try {
      errors = await responseClone.json();
      // eslint-disable-next-line no-empty, @typescript-eslint/no-unused-vars
    } catch (error) {}

    // The status goes with the error: a 5xx means the server is unreachable (backoff), a 4xx does not.
    throw Object.assign(
      new Error(errors?.message || `An unknown error occurred${responseClone.status ? ` (${responseClone.status})` : ""}.`),
      { status: responseClone.status }
    );
  }

  return response;
}
