import { NextRequest, NextResponse } from "next/server";
import { getAdminActor } from "@/lib/auth";
import { ensureSchema, getSql, revalidatePublicBookData } from "@/lib/db";
import { sanitizeRichTextHtml } from "@/lib/rich-text";

export const dynamic = "force-dynamic";

function isValidImageUrl(value: string): boolean {
  if (!value) return true;
  try {
    const url = new URL(value, "https://testmaster.invalid");
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  const actor = await getAdminActor();
  if (!actor || actor.role !== "superadmin") {
    return NextResponse.json({ error: "অনুমোদিত নয়।" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const imageFile = formData.get("image_file");
    const personTypeValue = formData.get("person_type");
    const personType =
      typeof personTypeValue === "string" ? personTypeValue : "";
    const fullName = String(formData.get("full_name") || "").trim();
    const role = String(formData.get("role") || "").trim();
    const bio = sanitizeRichTextHtml(String(formData.get("bio") || "").trim());
    const imageUrl = String(formData.get("image_url") || "").trim();
    const sortOrder = Number(formData.get("sort_order") || 0);

    if (!["author", "researcher"].includes(personType)) {
      return NextResponse.json({ error: "পরিচিতির ধরন সঠিক নয়।" }, { status: 400 });
    }
    if (!fullName || fullName.length > 160 || role.length > 160 || bio.length > 50000) {
      return NextResponse.json({ error: "নাম ও পরিচিতির তথ্য যাচাই করুন।" }, { status: 400 });
    }
    if (!isValidImageUrl(imageUrl)) {
      return NextResponse.json({ error: "ছবির URL অবশ্যই HTTP বা HTTPS হতে হবে।" }, { status: 400 });
    }
    if (imageFile !== null && !(imageFile instanceof File)) {
      return NextResponse.json({ error: "ছবির ফাইলটি সঠিক নয়।" }, { status: 400 });
    }
    if (imageFile instanceof File && imageFile.size > 2 * 1024 * 1024) {
      return NextResponse.json({ error: "ছবির ফাইল সর্বোচ্চ ২ MB হতে পারবে।" }, { status: 413 });
    }
    if (!Number.isInteger(sortOrder) || sortOrder < 0) {
      return NextResponse.json({ error: "ক্রম নম্বর সঠিক নয়।" }, { status: 400 });
    }

    let imageData: string | null = null;
    let imageMimeType = "";
    if (imageFile instanceof File) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(imageFile.type)) {
        return NextResponse.json(
          { error: "শুধু JPG, PNG অথবা WebP ছবি গ্রহণ করা হবে।" },
          { status: 400 }
        );
      }
      const bytes = Buffer.from(await imageFile.arrayBuffer());
      const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
      const isPng = bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a";
      const isWebp =
        bytes.subarray(0, 4).toString("ascii") === "RIFF" &&
        bytes.subarray(8, 12).toString("ascii") === "WEBP";
      if (!isJpeg && !isPng && !isWebp) {
        return NextResponse.json({ error: "ছবির ফাইলটি বৈধ নয়।" }, { status: 400 });
      }
      imageData = bytes.toString("base64");
      imageMimeType = imageFile.type;
    }

    await ensureSchema();
    const sql = getSql();
    const rows = await sql`
      INSERT INTO publication_people (
        person_type, full_name, role, bio, image_url, image_data, image_mime_type,
        sort_order, is_active
      )
      VALUES (
        ${personType}, ${fullName}, ${role}, ${bio},
        ${imageData ? "" : imageUrl},
        decode(NULLIF(${imageData || ""}, ''), 'base64'),
        ${imageMimeType}, ${sortOrder}, true
      )
      RETURNING id, person_type, full_name, role, bio, image_url,
        sort_order, is_active, created_at
    `;
    const person = rows[0];
    revalidatePublicBookData();
    return NextResponse.json(
      {
        person: {
          ...person,
          image_url: imageData
            ? `/api/public/people/${person.id}/image`
            : person.image_url,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/admin/people error:", error);
    return NextResponse.json({ error: "পরিচিতি যোগ করা যায়নি।" }, { status: 500 });
  }
}
