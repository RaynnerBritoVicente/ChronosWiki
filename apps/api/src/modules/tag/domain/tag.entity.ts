export class TagEntity {
  constructor(
    public readonly id: string,
    public readonly campaignId: string,
    public readonly name: string,
    public readonly color: string,
  ) {}

  /** Valida se a cor está no formato hex #rrggbb */
  static isValidColor(color: string): boolean {
    return /^#[0-9A-Fa-f]{6}$/.test(color)
  }
}
