export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export class NotFoundError extends ApiError {
  constructor(message = "Recurso não encontrado") {
    super(message, 404);
    this.name = "NotFoundError";
  }
}

export class EmptyQueryError extends Error {
  constructor(message = "Busca exige um termo") {
    super(message);
    this.name = "EmptyQueryError";
  }
}
