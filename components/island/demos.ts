// Calendar arithmetic uses local dates rather than 24-hour spans across DST.
function iso(day: Date) {
  return [day.getFullYear(), String(day.getMonth() + 1).padStart(2, "0"), String(day.getDate()).padStart(2, "0")].join(
    "-"
  );
}
export type Demo = {
  buttons: string[];
  message?: string;
  input?: "date" | "text";
  value?: string;
  today?: string;
};

export class Demos {
  private sale: "closed" | "live" | "packed" | "delivered" = "closed";
  product = "";
  code = "";
  date: string;
  diners = 1;
  unlocked = false;
  votes = [0, 0];
  flowers = 0;
  rescued = false;
  coffee = false;
  spinning = false;
  constructor(now = new Date()) {
    this.date = iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 100));
  }
  days(now = new Date()) {
    return Math.max(0, (Date.parse(this.date) - Date.parse(iso(now))) / 86400000);
  }
  get packed() {
    return this.sale === "packed";
  }
  get live() {
    return this.sale === "live";
  }
  status(model: string): Demo {
    switch (model) {
      case "ShopBag":
        if (this.live) return { buttons: ["Order tuna", "Order salmon"], message: "Live at the fish market" };
        if (this.packed)
          return { buttons: ["Find my parcel →"], message: this.product + " packed for the Shopee truck" };
        return {
          buttons: ["Start live sale"],
          message: this.sale === "delivered" ? "Order delivered by gull" : undefined,
        };
      case "Parcel":
        return this.packed
          ? { buttons: ["Send parcel"], message: this.product + " aboard" }
          : {
              buttons: ["Visit fish market →"],
              message: this.sale === "delivered" ? this.product + " delivered" : "Awaiting a fish order",
            };
      case "Lock":
        return {
          buttons: [this.unlocked ? "Lock gate" : "Tap badge"],
          message: this.unlocked ? "Access granted. Even to gulls." : "No gulls allowed",
        };
      case "Java":
        return {
          buttons: [this.coffee ? "Clear cups" : "Brew Java"],
          message: this.coffee ? "Two fresh instances of Coffee" : undefined,
        };
      case "Orchard":
        return { buttons: ["Red apple", "Green apple"], message: "Class vote · " + this.votes.join(" to ") };
      case "Volunteer":
        return {
          buttons: [this.rescued ? "Return buoy" : "Throw lifebuoy"],
          message: this.rescued ? "One wet volunteer rescued" : undefined,
        };
      case "Florist":
        return { buttons: [this.flowers === 74 ? "New bouquet" : "Add stems"], message: this.flowers + " / 74 stems" };
      case "Assembly":
        return {
          buttons: [this.spinning ? "Stop fan" : "Test flight"],
          message: this.spinning ? "Airborne fish approved" : undefined,
        };
      case "Pair":
        return { buttons: this.code ? ["Clear"] : [], input: "text", value: this.code };
      case "Calendar":
        return { buttons: [], input: "date", today: iso(new Date()), value: this.date };
      case "Supper":
        return {
          buttons: [this.diners === 3 ? "Start over" : "Invite a friend"],
          message: "Supper for " + this.diners,
        };
      default:
        return { buttons: [] };
    }
  }
  act(model: string, choice: number | string) {
    switch (model) {
      case "ShopBag":
        if (this.packed) return "Parcel";
        if (this.live) {
          this.product = choice === 1 ? "Salmon" : "Tuna";
          this.sale = "packed";
        } else this.sale = "live";
        break;
      case "Parcel":
        if (!this.packed) return "ShopBag";
        this.sale = "delivered";
        break;
      case "Lock":
        this.unlocked = !this.unlocked;
        break;
      case "Java":
        this.coffee = !this.coffee;
        break;
      case "Volunteer":
        this.rescued = !this.rescued;
        break;
      case "Orchard":
        this.votes[choice === 1 ? 1 : 0]++;
        break;
      case "Assembly":
        this.spinning = !this.spinning;
        break;
      case "Florist":
        this.flowers = this.flowers === 74 ? 0 : Math.min(74, this.flowers + 10);
        break;
      case "Pair":
        this.code = typeof choice === "string" ? choice.slice(0, 48) : "";
        break;
      case "Calendar":
        if (typeof choice === "string" && /^\d{4}-\d\d-\d\d$/.test(choice) && Number.isFinite(Date.parse(choice)))
          this.date = choice;
        break;
      case "Supper":
        this.diners = (this.diners % 3) + 1;
        break;
    }
  }
}
