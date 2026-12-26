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

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const actor = await getAdminActor();
  if (!actor || actor.role !== "superadmin") {
    return NextResponse.json({ error: "অনুমোদিত নয়।" }, { status: 401 });
  }

  try {
    await ensureSchema();
    const { id } = await params;
    const personId = Number(id);
    if (!Number.isInteger(personId) || personId <= 0) {
      return NextResponse.json({ error: "অবৈধ পরিচিতি আইডি।" }, { status: 400 });
    }

    const sql = getSql();
    const formData = req.headers
      .get("content-type")
      ?.includes("multipart/form-data")
      ? await req.formData()
      : null;
    const body = formData
      ? Object.fromEntries(formData.entries())
      : await req.json();
    const imageFileValue = formData?.get("image_file");
    const imageFile =
      imageFileValue instanceof File && imageFileValue.name
        ? imageFileValue
        : null;
    const existing = await sql`
      SELECT id, person_type, full_name, role, bio, image_url, image_mime_type,
        sort_order, is_active
      FROM publication_people
      WHERE id = ${personId}
    `;
    if (existing.length === 0) {
      return NextResponse.json({ error: "পরিচিতি পাওয়া যায়নি।" }, { status: 404 });
    }
    const prev = existing[0];
    const personType =
      body.person_type === "author" || body.person_type === "researcher"
        ? body.person_type
        : prev.person_type;
    const fullName =
      body.full_name === undefined ? prev.full_name : String(body.full_name).trim();
    const role = body.role === undefined ? prev.role : String(body.role).trim();
    const bio =
      body.bio === undefined
        ? prev.bio
        : sanitizeRichTextHtml(String(body.bio).trim());
    const requestedImageUrl =
      body.image_url === undefined ? undefined : String(body.image_url).trim();
    const sortOrder =
      body.sort_order === undefined ? prev.sort_order : Number(body.sort_order);
    const isActive =
      body.is_active === true || body.is_active === "true"
        ? true
        : body.is_active === false || body.is_active === "false"
          ? false
          : prev.is_active;

    if (
      !fullName ||
      fullName.length > 160 ||
      role.length > 160 ||
      bio.length > 50000 ||
      !Number.isInteger(sortOrder) ||
      sortOrder < 0
    ) {
      return NextResponse.json({ error: "নাম ও পরিচিতির তথ্য যাচাই করুন।" }, { status: 400 });
    }

    let imageData = "";
    let imageMimeType = "";
    if (imageFile) {
      if (imageFile.size > 2 * 1024 * 1024) {
        return NextResponse.json({ error: "ছবির ফাইল সর্বোচ্চ ২ MB হতে পারবে।" }, { status: 413 });
      }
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

    const keepsUploadedImage =
      requestedImageUrl === `/api/public/people/${personId}/image`;
    const clearImage =
      !imageFile && requestedImageUrl !== undefined && !keepsUploadedImage;
    const imageUrl = imageFile
      ? ""
      : requestedImageUrl === undefined || keepsUploadedImage
        ? prev.image_url
        : requestedImageUrl;
    if (requestedImageUrl && !isValidImageUrl(requestedImageUrl)) {
      return NextResponse.json(
        { error: "ছবির URL অবশ্যই HTTP বা HTTPS হতে হবে।" },
        { status: 400 }
      );
    }

    const updated = await sql`
      UPDATE publication_people
      SET
        person_type = ${personType},
        full_name = ${fullName},
        role = ${role},
        bio = ${bio},
        image_url = ${imageUrl},
        image_data = CASE
          WHEN ${Boolean(imageFile)} THEN decode(NULLIF(${imageData}, ''), 'base64')
          WHEN ${clearImage} THEN NULL
          ELSE image_data
        END,
        image_mime_type = CASE
          WHEN ${Boolean(imageFile)} THEN ${imageMimeType}
          WHEN ${clearImage} THEN ''
          ELSE image_mime_type
        END,
        sort_order = ${sortOrder},
        is_active = ${isActive}
      WHERE id = ${personId}
      RETURNING id, person_type, full_name, role, bio, image_url,
        sort_order, is_active, created_at
    `;
    const person = updated[0];
    revalidatePublicBookData();
    return NextResponse.json({
      person: {
        ...person,
        image_url: imageFile
          ? `/api/public/people/${person.id}/image`
          : person.image_url,
      },
    });
  } catch (error) {
    console.error("PATCH /api/admin/people/[id] error:", error);
    return NextResponse.json({ error: "পরিচিতি আপডেট করা যায়নি।" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const actor = await getAdminActor();
  if (!actor || actor.role !== "superadmin") {
    return NextResponse.json({ error: "অনুমোদিত নয়।" }, { status: 401 });
  }

  try {
    await ensureSchema();
    const { id } = await params;
    const personId = Number(id);
    if (!Number.isInteger(personId) || personId <= 0) {
      return NextResponse.json({ error: "অবৈধ পরিচিতি আইডি।" }, { status: 400 });
    }
    const sql = getSql();
    await sql`
      UPDATE publication_people
      SET is_active = FALSE
      WHERE id = ${personId}
    `;
    revalidatePublicBookData();
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/admin/people/[id] error:", error);
    return NextResponse.json({ error: "পরিচিতি মুছতে সমস্যা হয়েছে।" }, { status: 500 });
  }
}
