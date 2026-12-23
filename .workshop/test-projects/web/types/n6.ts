declare function total(a:{price:number}[],b:number):number;declare function notify(f:()=>Promise<void>):Promise<void>;
import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";

describe("total", () => {
  it("subtracts the discount", () => {
    assert.equal(total([{ price: 100 }], 0.1), 90);
  });

  it("calls the sender once", async () => {
    const send = mock.fn(async () => {});
    await notify(send);
    assert.equal(send.mock.callCount(), 1);
  });
});
