import { expect, test } from "@playwright/test";
import { keepSide } from "@/lib/demo-clock";
import { istDate, istWeekday, rupees } from "@/lib/format";
import { classesToRecover, classesYouCanMiss, gpa, grade } from "@/lib/grades";
import { MAX_PHOTO_BYTES, parsePhoto } from "@/lib/photo";
import { rupeesInWords } from "@/lib/words";

test.describe("grading", () => {
  for (const [total, letter, points] of [
    [100, "O", 10],
    [90, "O", 10],
    [89, "A+", 9],
    [45, "C", 5],
    [40, "P", 4],
    [39, "F", 0],
    [0, "F", 0],
  ] as const) {
    test(`${total} marks is ${letter}`, () => expect(grade(total)).toEqual({ letter, points }));
  }

  test("GPA is weighted by credits", () => {
    expect(
      gpa([
        { credits: 4, internal: 38, external: 55 }, // O, 10
        { credits: 2, internal: 20, external: 22 }, // P, 4
      ]),
    ).toBe(8);
  });

  test("GPA leaves out subjects that are not fully marked, and is null with none", () => {
    expect(gpa([{ credits: 4, internal: 38, external: 55 }, { credits: 3, internal: 30, external: null }])).toBe(10);
    expect(gpa([{ credits: 3, internal: 30, external: null }])).toBeNull();
  });
});

test("the 75% sums are right for every tally up to 60 classes", () => {
  const ok = (a: number, h: number) => a / h >= 0.75;
  // Collected and checked once: an expect() per tally is thousands of reported steps.
  const wrong: string[] = [];
  for (let held = 1; held <= 60; held++) {
    for (let attended = 0; attended <= held; attended++) {
      const need = classesToRecover(attended, held);
      const spare = classesYouCanMiss(attended, held);
      const right = ok(attended, held)
        ? need === 0 && ok(attended, held + spare) && !ok(attended, held + spare + 1)
        : spare === 0 && ok(attended + need, held + need) && !ok(attended + need - 1, held + need - 1);
      if (!right) wrong.push(`${attended}/${held}: attend ${need}, miss ${spare}`);
    }
  }
  expect(wrong).toEqual([]);
});

test("a backfilled class never carries a student across 75%", () => {
  expect(keepSide(3, 4, false, false)).toBe(true); // 3/5 would be a new shortage
  expect(keepSide(9, 10, false, false)).toBe(false); // plenty of room to miss one
  expect(keepSide(2, 3, true, true)).toBe(false); // 3/4 would heal it
  expect(keepSide(4, 8, true, true)).toBe(true);
});

test("amounts in words, Indian style", () => {
  expect(rupeesInWords(0)).toBe("Zero rupees only");
  expect(rupeesInWords(62_500)).toBe("Sixty-two thousand five hundred rupees only");
  expect(rupeesInWords(1_850)).toBe("One thousand eight hundred fifty rupees only");
  expect(rupeesInWords(1_20_00_019)).toBe("One crore twenty lakh nineteen rupees only");
  expect(rupees(1_25_000)).toBe("₹1,25,000");
});

test("dates follow Indian time, not the server's", () => {
  // 19:00 UTC on Sunday is already 00:30 on Monday in India.
  const t = Date.UTC(2026, 10, 15, 19, 0);
  expect(istDate(t)).toBe("2026-11-16");
  expect(istWeekday(istDate(t))).toBe(1);
});

test.describe("photo uploads", () => {
  const url = (bytes: Buffer, claimed = "image/jpeg") => `data:${claimed};base64,${bytes.toString("base64")}`;
  const jpeg = (size: number) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(size - 4)]);

  test("accepts a JPEG and reads the type from its bytes", () => {
    expect(parsePhoto(url(jpeg(500), "image/png"))?.mime).toBe("image/jpeg");
  });
  test("refuses anything else, whatever it claims to be", () => {
    const html = Buffer.from("<script>alert(1)</script>".padEnd(300));
    expect(parsePhoto(url(html))).toBeNull();
    expect(parsePhoto("https://example.com/cat.jpg")).toBeNull();
    expect(parsePhoto(null)).toBeNull();
  });
  test("refuses a file over the limit", () => {
    expect(parsePhoto(url(jpeg(MAX_PHOTO_BYTES)))).not.toBeNull();
    expect(parsePhoto(url(jpeg(MAX_PHOTO_BYTES + 1)))).toBeNull();
  });
});
