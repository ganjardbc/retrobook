// Seeder level produksi: mengisi 5 akun dummy berbahasa Indonesia yang realistis beserta
// seluruh relasi (post, wall post, share, like, komentar, tag, hashtag, saved, pertemanan,
// poke, chat, notifikasi, album & foto, grup, event, catatan, life event, laporan, pengumuman).
// Aman dijalankan di production: TIDAK menghapus data yang sudah ada dan idempoten.
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// Hash argon2id untuk password `fesbuk-demo`
const DEMO_PASSWORD_HASH =
  '$argon2id$v=19$m=65536,t=3,p=4$s3CoR8CXLGDWhJt4vcp8NQ$VdfFqa6vc/rRn+fX8gylMS9MstConaTkkjfA5k7cDYU'

const now = Date.now()
const minsAgo = (m) => new Date(now - m * 60_000)
const hoursAgo = (h) => new Date(now - h * 3_600_000)
const daysAgo = (d) => new Date(now - d * 86_400_000)
const daysAhead = (d) => new Date(now + d * 86_400_000)

const pair = (a, b) => (a < b ? [a, b] : [b, a])

const ACCOUNTS = [
  {
    username: 'rizkypratama',
    email: 'rizky.pratama@coderium.id',
    displayName: 'Rizky Pratama',
    bio: 'Software engineer di Jakarta Selatan. Suka ngopi manual brew, gowes pagi, dan ngoprek server.',
    hometown: 'Bandung',
    currentCity: 'Jakarta Selatan',
    workplace: 'PT Nusantara Digital Kreatif',
    school: 'Institut Teknologi Bandung',
    birthday: new Date('1994-05-14'),
    avatarUrl: 'https://picsum.photos/seed/fesbuk-rizky/300/300',
    coverUrl: 'https://picsum.photos/seed/fesbuk-rizky-cover/1200/420',
  },
  {
    username: 'nadiautami',
    email: 'nadia.utami@coderium.id',
    displayName: 'Nadia Utami',
    bio: 'UI/UX designer & pecinta buku. Lagi eksplor tempat makan enak sekitar Jogja dan Bandung.',
    hometown: 'Yogyakarta',
    currentCity: 'Bandung',
    workplace: 'Studio Aksara Desain',
    school: 'Universitas Gadjah Mada',
    birthday: new Date('1996-09-22'),
    avatarUrl: 'https://picsum.photos/seed/fesbuk-nadia/300/300',
    coverUrl: 'https://picsum.photos/seed/fesbuk-nadia-cover/1200/420',
  },
  {
    username: 'dimaswijaya',
    email: 'dimas.wijaya@coderium.id',
    displayName: 'Dimas Wijaya',
    bio: 'Anak rantau di Surabaya. Fotografi jalanan, kopi tubruk, dan kadang main futsal kalau nggak hujan.',
    hometown: 'Malang',
    currentCity: 'Surabaya',
    workplace: 'Kopi Senja Roastery',
    school: 'Universitas Brawijaya',
    birthday: new Date('1993-11-08'),
    avatarUrl: 'https://picsum.photos/seed/fesbuk-dimas/300/300',
    coverUrl: 'https://picsum.photos/seed/fesbuk-dimas-cover/1200/420',
  },
  {
    username: 'sarikusuma',
    email: 'sari.kusuma@coderium.id',
    displayName: 'Sari Kusuma',
    bio: 'Digital marketer yang hobi masak menu rumahan. Berbagi resep simpel dan cerita sehari-hari.',
    hometown: 'Semarang',
    currentCity: 'Tangerang Selatan',
    workplace: 'Ruang Tumbuh Media',
    school: 'Universitas Diponegoro',
    birthday: new Date('1995-03-19'),
    avatarUrl: 'https://picsum.photos/seed/fesbuk-sari/300/300',
    coverUrl: 'https://picsum.photos/seed/fesbuk-sari-cover/1200/420',
  },
  {
    username: 'fajarhidayat',
    email: 'fajar.hidayat@coderium.id',
    displayName: 'Fajar Hidayat',
    bio: 'Mahasiswa tingkat akhir & freelancer web. Masih sering kangen tampilan sosmed jaman 2015.',
    hometown: 'Bogor',
    currentCity: 'Depok',
    workplace: 'Freelance Web Developer',
    school: 'Universitas Indonesia',
    birthday: new Date('1999-07-30'),
    avatarUrl: 'https://picsum.photos/seed/fesbuk-fajar/300/300',
    coverUrl: 'https://picsum.photos/seed/fesbuk-fajar-cover/1200/420',
  },
]

async function seedProd() {
  const existing = await prisma.user.findMany({
    where: { username: { in: ACCOUNTS.map((a) => a.username) } },
    select: { username: true },
  })
  if (existing.length > 0) {
    console.log(
      `[seed:prod] Melewati: akun dummy sudah ada (${existing.map((u) => u.username).join(', ')}).`,
    )
    return
  }

  const existingAdmin = await prisma.user.findFirst({
    where: { role: 'ADMIN', deletedAt: null },
    select: { id: true },
  })

  await prisma.$transaction(
    async (tx) => {
      // 1. Users (5 akun dummy berbahasa Indonesia)
      const users = {}
      for (let i = 0; i < ACCOUNTS.length; i++) {
        const a = ACCOUNTS[i]
        users[a.username] = await tx.user.create({
          data: {
            ...a,
            passwordHash: DEMO_PASSWORD_HASH,
            role: 'USER',
            status: 'ACTIVE',
            isBot: false,
            profileInfoPrivacy: 'PUBLIC',
            friendsPrivacy: 'PUBLIC',
            defaultPostPrivacy: 'FRIENDS',
            lastSeenAt: minsAgo(i * 7 + 2),
            createdAt: daysAgo(400 - i * 15),
          },
        })
      }

      const rizky = users.rizkypratama
      const nadia = users.nadiautami
      const dimas = users.dimaswijaya
      const sari = users.sarikusuma
      const fajar = users.fajarhidayat
      const actorForAdminTables = existingAdmin?.id ?? rizky.id

      // 2. Friendships (campuran ACCEPTED & PENDING)
      const acceptedPairs = [
        [rizky, nadia, 180],
        [rizky, dimas, 150],
        [rizky, sari, 120],
        [nadia, dimas, 110],
        [nadia, sari, 95],
        [dimas, sari, 80],
        [nadia, fajar, 45],
        [sari, fajar, 30],
      ]
      for (const [req, addr, days] of acceptedPairs) {
        const [pairLowId, pairHighId] = pair(req.id, addr.id)
        await tx.friendship.create({
          data: {
            requesterId: req.id,
            addresseeId: addr.id,
            pairLowId,
            pairHighId,
            status: 'ACCEPTED',
            createdAt: daysAgo(days),
            respondedAt: daysAgo(days - 1),
          },
        })
      }
      // Pending friend requests (agar menu Friend Requests terisi)
      const pendingPairs = [
        [fajar, rizky, 2],
        [fajar, dimas, 1],
      ]
      for (const [req, addr, days] of pendingPairs) {
        const [pairLowId, pairHighId] = pair(req.id, addr.id)
        await tx.friendship.create({
          data: {
            requesterId: req.id,
            addresseeId: addr.id,
            pairLowId,
            pairHighId,
            status: 'PENDING',
            createdAt: daysAgo(days),
          },
        })
      }

      // 3. Groups & GroupMembers
      const groupNgopi = await tx.group.create({
        data: {
          name: 'Komunitas Ngopi & Kerja Remote',
          description:
            'Tempat berbagi rekomendasi coffee shop dengan Wi-Fi kencang, colokan aman, dan kopi enak di Indonesia.',
          privacy: 'PUBLIC',
          avatarUrl: 'https://picsum.photos/seed/fesbuk-grp-ngopi/300/300',
          createdBy: rizky.id,
          createdAt: daysAgo(90),
        },
      })
      const groupKuliner = await tx.group.create({
        data: {
          name: 'Dapur & Kuliner Nusantara',
          description:
            'Berbagi resep masakan rumahan, jajanan pasar, dan review warung makan legendaris.',
          privacy: 'PUBLIC',
          avatarUrl: 'https://picsum.photos/seed/fesbuk-grp-kuliner/300/300',
          createdBy: sari.id,
          createdAt: daysAgo(75),
        },
      })
      const groupNostalgia = await tx.group.create({
        data: {
          name: 'Nostalgia Internet 2010-2015',
          description:
            'Kumpulan cerita warnet, status alay, poke teman, dan serunya media sosial sebelum era algoritma ribet.',
          privacy: 'CLOSED',
          avatarUrl: 'https://picsum.photos/seed/fesbuk-grp-nostalgia/300/300',
          createdBy: fajar.id,
          createdAt: daysAgo(40),
        },
      })

      const memberships = [
        [groupNgopi.id, rizky.id, 'ADMIN', 90],
        [groupNgopi.id, nadia.id, 'MEMBER', 85],
        [groupNgopi.id, dimas.id, 'ADMIN', 80],
        [groupNgopi.id, fajar.id, 'MEMBER', 20],
        [groupKuliner.id, sari.id, 'ADMIN', 75],
        [groupKuliner.id, nadia.id, 'MEMBER', 70],
        [groupKuliner.id, rizky.id, 'MEMBER', 60],
        [groupKuliner.id, dimas.id, 'MEMBER', 55],
        [groupNostalgia.id, fajar.id, 'ADMIN', 40],
        [groupNostalgia.id, rizky.id, 'MEMBER', 35],
        [groupNostalgia.id, sari.id, 'MEMBER', 30],
      ]
      await tx.groupMember.createMany({
        data: memberships.map(([groupId, userId, role, d]) => ({
          groupId,
          userId,
          role,
          joinedAt: daysAgo(d),
        })),
      })

      // 4. Hashtags
      const tagNames = [
        'ngopi',
        'wfh',
        'kuliner',
        'bandung',
        'jakarta',
        'surabaya',
        'nostalgia2015',
        'akhirpekan',
        'masakrumahan',
        'fotografijalanan',
      ]
      const hashtags = {}
      for (const tag of tagNames) {
        hashtags[tag] = await tx.hashtag.create({ data: { tag } })
      }

      // 5. Posts (biasa, bergambar, wall post, group post, On This Day 1 tahun lalu, ONLY_ME)
      const createPostWithTags = async (data, tagList = []) => {
        const post = await tx.post.create({ data })
        for (const tag of tagList) {
          if (hashtags[tag]) {
            await tx.postHashtag.create({
              data: { postId: post.id, hashtagId: hashtags[tag].id, createdAt: data.createdAt },
            })
          }
        }
        return post
      }

      const p1 = await createPostWithTags(
        {
          authorId: rizky.id,
          content:
            'Pagi ini nyobain seduh V60 pakai biji Gayo Wine baru. Asamnya segar banget buat nemenin kerja dari rumah! #ngopi #wfh #jakarta',
          imageUrl: 'https://picsum.photos/seed/fesbuk-post-kopi/900/600',
          feeling: 'happy',
          privacy: 'PUBLIC',
          createdAt: hoursAgo(2),
        },
        ['ngopi', 'wfh', 'jakarta'],
      )

      const p2 = await createPostWithTags(
        {
          authorId: nadia.id,
          content:
            'Sore-sore di Jalan Braga Bandung memang paling pas buat jalan santai sambil cari sketsa ide baru. Ada rekomendasi kedai kopi yang tenang? #bandung #ngopi #akhirpekan',
          imageUrl: 'https://picsum.photos/seed/fesbuk-post-braga/900/600',
          feeling: 'relaxed',
          privacy: 'PUBLIC',
          createdAt: hoursAgo(5),
        },
        ['bandung', 'ngopi', 'akhirpekan'],
      )

      const p3 = await createPostWithTags(
        {
          authorId: sari.id,
          content:
            'Menu makan siang hari ini: ayam suwir kemangi pedas + tempe mendoan hangat. Bikinnya cuma 25 menit tapi nambah nasi terus! #kuliner #masakrumahan',
          imageUrl: 'https://picsum.photos/seed/fesbuk-post-masak/900/600',
          feeling: 'hungry',
          privacy: 'PUBLIC',
          createdAt: hoursAgo(9),
        },
        ['kuliner', 'masakrumahan'],
      )

      const p4 = await createPostWithTags(
        {
          authorId: dimas.id,
          content:
            'Lagi motret suasana stasiun sore tadi pas langitnya lagi oranye bagus banget. Kadang momen terbaik datang pas nggak sengaja bawa kamera. #fotografijalanan #surabaya',
          imageUrl: 'https://picsum.photos/seed/fesbuk-post-stasiun/900/600',
          feeling: 'inspired',
          privacy: 'FRIENDS',
          createdAt: daysAgo(1),
        },
        ['fotografijalanan', 'surabaya'],
      )

      const p5 = await createPostWithTags(
        {
          authorId: fajar.id,
          content:
            'Baru sadar betapa tenangnya timeline kalau isinya cuma update teman dekat tanpa video pendek berseliweran. Berasa balik ke tahun 2015! #nostalgia2015',
          feeling: 'nostalgic',
          privacy: 'PUBLIC',
          createdAt: daysAgo(2),
        },
        ['nostalgia2015'],
      )

      // Wall post: Nadia menulis di wall Rizky
      const p6 = await createPostWithTags({
        authorId: nadia.id,
        wallOwnerId: rizky.id,
        content:
          'Riz, minggu depan jadi mampir Bandung kan? Jangan lupa bawa oleh-oleh kopi yang kemarin kamu ceritain ya!',
        privacy: 'FRIENDS',
        createdAt: daysAgo(2),
      })

      // Shared post: Sari membagikan postingan kopi Rizky
      const p7 = await createPostWithTags(
        {
          authorId: sari.id,
          sharedFromId: p1.id,
          content: 'Setuju banget! Pagi tanpa kopi rasanya belum mulai harinya. #ngopi',
          privacy: 'PUBLIC',
          createdAt: hoursAgo(1),
        },
        ['ngopi'],
      )

      // Group posts
      const p8 = await createPostWithTags(
        {
          authorId: dimas.id,
          groupId: groupNgopi.id,
          content:
            'Buat teman-teman di Surabaya timur, kedai di sekitar Dharmahusada sekarang buka dari jam 7 pagi. Wi-Fi tembus 100 Mbps dan banyak stopkontak! #ngopi #surabaya',
          privacy: 'PUBLIC',
          createdAt: daysAgo(3),
        },
        ['ngopi', 'surabaya'],
      )

      const p9 = await createPostWithTags(
        {
          authorId: sari.id,
          groupId: groupKuliner.id,
          content:
            'Tips biar sambal matah tetap segar dan harum: iris serai bagian putihnya saja tipis-tipis, lalu siram minyak kelapa panas pas mau disajikan. #kuliner #masakrumahan',
          privacy: 'PUBLIC',
          createdAt: daysAgo(4),
        },
        ['kuliner', 'masakrumahan'],
      )

      const p10 = await createPostWithTags(
        {
          authorId: fajar.id,
          groupId: groupNostalgia.id,
          content:
            'Siapa dulu yang tiap pulang sekolah langsung ke warnet cuma buat cek notifikasi poke dan update status? #nostalgia2015',
          privacy: 'PUBLIC',
          createdAt: daysAgo(5),
        },
        ['nostalgia2015'],
      )

      // Post privat (ONLY_ME) untuk catatan pribadi Rizky
      await createPostWithTags({
        authorId: rizky.id,
        content:
          'Catatan pribadi: target bulan ini lari pagi minimal 3x seminggu dan selesaikan migrasi server sebelum akhir pekan.',
        privacy: 'ONLY_ME',
        createdAt: daysAgo(6),
      })

      // Post 1 tahun lalu (untuk fitur On This Day / Kenangan Hari Ini)
      const oneYearAgo = new Date()
      oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1)
      await createPostWithTags(
        {
          authorId: rizky.id,
          content:
            'Setahun lalu tepat hari ini pertama kali pindah kerja remote penuh. Awalnya kagok, sekarang malah ketagihan ngatur waktu sendiri! #wfh',
          privacy: 'PUBLIC',
          createdAt: oneYearAgo,
        },
        ['wfh'],
      )

      // Tag teman di postingan
      await tx.postTag.createMany({
        data: [
          { postId: p2.id, userId: sari.id },
          { postId: p2.id, userId: rizky.id },
          { postId: p4.id, userId: nadia.id },
        ],
      })

      // Saved posts
      await tx.savedPost.createMany({
        data: [
          { userId: rizky.id, postId: p3.id, createdAt: hoursAgo(4) },
          { userId: nadia.id, postId: p9.id, createdAt: daysAgo(1) },
          { userId: fajar.id, postId: p8.id, createdAt: daysAgo(1) },
        ],
      })

      // 6. Comments
      const c1 = await tx.comment.create({
        data: {
          postId: p1.id,
          authorId: dimas.id,
          content: 'Wah mantap Gayo Wine! Beli di roastery mana tuh, Riz?',
          createdAt: minsAgo(90),
        },
      })
      const c2 = await tx.comment.create({
        data: {
          postId: p1.id,
          authorId: rizky.id,
          content: 'Beli dari langganan di Kemang, Dim. Nanti pas ke Surabaya aku bawain sampelnya!',
          createdAt: minsAgo(75),
        },
      })
      const c3 = await tx.comment.create({
        data: {
          postId: p2.id,
          authorId: sari.id,
          content: 'Coba mampir ke daerah Cihapit deh Nad, banyak tempat ngopi yang adem buat kerja.',
          createdAt: hoursAgo(4),
        },
      })
      const c4 = await tx.comment.create({
        data: {
          postId: p3.id,
          authorId: nadia.id,
          content: 'Lihat fotonya aja langsung lapar Mbak Sari! Bagi resep bumbunya dong.',
          createdAt: hoursAgo(7),
        },
      })
      const c5 = await tx.comment.create({
        data: {
          postId: p4.id,
          authorId: rizky.id,
          content: 'Komposisinya cakep banget Dim! Pakai lensa berapa mm nih?',
          createdAt: hoursAgo(20),
        },
      })
      const c6 = await tx.comment.create({
        data: {
          postId: p5.id,
          authorId: rizky.id,
          content: 'Setuju banget Jar, lebih fokus ke obrolan sama teman beneran.',
          createdAt: daysAgo(1),
        },
      })
      await tx.comment.create({
        data: {
          postId: p6.id,
          authorId: rizky.id,
          content: 'Siap Nad! InsyaAllah Sabtu pagi sudah sampai Bandung.',
          createdAt: daysAgo(1),
        },
      })

      // 7. Likes (pada Post dan pada Comment)
      await tx.like.createMany({
        data: [
          { userId: nadia.id, postId: p1.id, createdAt: minsAgo(100) },
          { userId: dimas.id, postId: p1.id, createdAt: minsAgo(95) },
          { userId: sari.id, postId: p1.id, createdAt: minsAgo(80) },
          { userId: rizky.id, postId: p2.id, createdAt: hoursAgo(4) },
          { userId: sari.id, postId: p2.id, createdAt: hoursAgo(4) },
          { userId: fajar.id, postId: p2.id, createdAt: hoursAgo(3) },
          { userId: rizky.id, postId: p3.id, createdAt: hoursAgo(8) },
          { userId: nadia.id, postId: p3.id, createdAt: hoursAgo(7) },
          { userId: dimas.id, postId: p3.id, createdAt: hoursAgo(6) },
          { userId: rizky.id, postId: p4.id, createdAt: hoursAgo(22) },
          { userId: nadia.id, postId: p4.id, createdAt: hoursAgo(21) },
          { userId: sari.id, postId: p5.id, createdAt: daysAgo(1) },
          { userId: nadia.id, postId: p5.id, createdAt: daysAgo(1) },
          { userId: rizky.id, postId: p7.id, createdAt: minsAgo(30) },
          { userId: rizky.id, postId: p8.id, createdAt: daysAgo(2) },
          { userId: nadia.id, postId: p9.id, createdAt: daysAgo(3) },
          { userId: rizky.id, postId: p10.id, createdAt: daysAgo(4) },
          // Likes pada komentar
          { userId: rizky.id, commentId: c1.id, createdAt: minsAgo(85) },
          { userId: dimas.id, commentId: c2.id, createdAt: minsAgo(70) },
          { userId: nadia.id, commentId: c3.id, createdAt: hoursAgo(3) },
          { userId: sari.id, commentId: c4.id, createdAt: hoursAgo(6) },
          { userId: dimas.id, commentId: c5.id, createdAt: hoursAgo(18) },
          { userId: fajar.id, commentId: c6.id, createdAt: daysAgo(1) },
        ],
      })

      // 8. Pokes
      await tx.poke.createMany({
        data: [
          { fromUserId: nadia.id, toUserId: rizky.id, seenAt: null, createdAt: hoursAgo(3) },
          { fromUserId: fajar.id, toUserId: sari.id, seenAt: null, createdAt: hoursAgo(6) },
          { fromUserId: dimas.id, toUserId: nadia.id, seenAt: daysAgo(1), createdAt: daysAgo(2) },
        ],
      })

      // 9. Messages & ConversationState
      await tx.message.createMany({
        data: [
          {
            senderId: nadia.id,
            receiverId: rizky.id,
            content: 'Halo Riz, jadi ke Bandung akhir pekan ini?',
            readAt: minsAgo(40),
            createdAt: minsAgo(45),
          },
          {
            senderId: rizky.id,
            receiverId: nadia.id,
            content: 'Jadi dong Nad! Berangkat Sabtu pagi naik kereta.',
            readAt: minsAgo(35),
            createdAt: minsAgo(38),
          },
          {
            senderId: nadia.id,
            receiverId: rizky.id,
            content: 'Oke sip, nanti kita ketemuan di kedai kopi dekat Braga ya.',
            readAt: null,
            createdAt: minsAgo(15),
          },
          {
            senderId: dimas.id,
            receiverId: rizky.id,
            content: 'Riz, resep rasio V60 yang tadi pagi pakai 1:15 atau 1:16?',
            readAt: null,
            createdAt: minsAgo(25),
          },
          {
            senderId: sari.id,
            receiverId: nadia.id,
            content: 'Nad, aku sudah kirim resep ayam suwir kemangi lewat catatan ya!',
            readAt: hoursAgo(2),
            createdAt: hoursAgo(3),
          },
        ],
      })

      await tx.conversationState.createMany({
        data: [
          { userId: rizky.id, peerId: nadia.id, clearedAt: daysAgo(30) },
          { userId: nadia.id, peerId: rizky.id, clearedAt: daysAgo(30) },
        ],
      })

      // 10. Albums & Photos
      const albumRizky = await tx.album.create({
        data: {
          ownerId: rizky.id,
          name: 'Kopi & Gowes Pagi',
          privacy: 'PUBLIC',
          createdAt: daysAgo(30),
        },
      })
      const albumNadia = await tx.album.create({
        data: {
          ownerId: nadia.id,
          name: 'Sudut Kota Bandung',
          privacy: 'PUBLIC',
          createdAt: daysAgo(25),
        },
      })
      const albumDimas = await tx.album.create({
        data: {
          ownerId: dimas.id,
          name: 'Jalanan Surabaya',
          privacy: 'FRIENDS',
          createdAt: daysAgo(20),
        },
      })
      await tx.photo.createMany({
        data: [
          {
            albumId: albumRizky.id,
            ownerId: rizky.id,
            url: 'https://picsum.photos/seed/fesbuk-alb-1/900/600',
            caption: 'Seduhan pertama sebelum mulai kerja.',
            createdAt: daysAgo(28),
          },
          {
            albumId: albumRizky.id,
            ownerId: rizky.id,
            url: 'https://picsum.photos/seed/fesbuk-alb-2/900/600',
            caption: 'Gowes santai Minggu pagi sekitar Senayan.',
            createdAt: daysAgo(14),
          },
          {
            albumId: albumNadia.id,
            ownerId: nadia.id,
            url: 'https://picsum.photos/seed/fesbuk-alb-3/900/600',
            caption: 'Bangunan tua di sekitar Jalan Asia Afrika.',
            createdAt: daysAgo(22),
          },
          {
            albumId: albumNadia.id,
            ownerId: nadia.id,
            url: 'https://picsum.photos/seed/fesbuk-alb-4/900/600',
            caption: 'Hujan sore di Dago.',
            createdAt: daysAgo(10),
          },
          {
            albumId: albumDimas.id,
            ownerId: dimas.id,
            url: 'https://picsum.photos/seed/fesbuk-alb-5/900/600',
            caption: 'Senja di Stasiun Gubeng.',
            createdAt: daysAgo(18),
          },
        ],
      })

      // 11. Events & RSVPs
      const eventNgopi = await tx.event.create({
        data: {
          title: 'Kopi Darat & Sharing Web Dev Santai',
          description:
            'Kumpul santai bahas pengembangan web, desain UI klasik, dan tukar pengalaman kerja remote.',
          location: 'Kedai Kopi Cihapit, Bandung',
          startsAt: daysAhead(5),
          createdBy: rizky.id,
          createdAt: daysAgo(7),
        },
      })
      const eventFoto = await tx.event.create({
        data: {
          title: 'Hunting Foto Jalanan Pagi Hari',
          description: 'Jalan bareng dari Kota Tua sampai Pelabuhan Sunda Kelapa sambil motret.',
          location: 'Kota Tua, Jakarta Barat',
          startsAt: daysAhead(12),
          createdBy: dimas.id,
          createdAt: daysAgo(4),
        },
      })
      await tx.eventRsvp.createMany({
        data: [
          { eventId: eventNgopi.id, userId: rizky.id, status: 'GOING' },
          { eventId: eventNgopi.id, userId: nadia.id, status: 'GOING' },
          { eventId: eventNgopi.id, userId: sari.id, status: 'MAYBE' },
          { eventId: eventNgopi.id, userId: fajar.id, status: 'GOING' },
          { eventId: eventFoto.id, userId: dimas.id, status: 'GOING' },
          { eventId: eventFoto.id, userId: rizky.id, status: 'GOING' },
          { eventId: eventFoto.id, userId: nadia.id, status: 'DECLINED' },
        ],
      })

      // 12. Notes
      await tx.note.createMany({
        data: [
          {
            authorId: sari.id,
            title: 'Resep Ayam Suwir Kemangi Simpel (25 Menit)',
            body: 'Bahan: 500gr dada ayam rebus lalu suwir, 2 ikat daun kemangi, 8 bawang merah, 4 bawang putih, 10 cabai rawit, 2 lembar daun jeruk.\n\nCara membuat:\n1. Tumis bumbu halus dan daun jeruk sampai harum.\n2. Masukkan ayam suwir, garam, dan sedikit gula.\n3. Aduk rata, masukkan kemangi sesaat sebelum diangkat.',
            privacy: 'PUBLIC',
            createdAt: hoursAgo(8),
          },
          {
            authorId: rizky.id,
            title: 'Daftar Perlengkapan Kerja Remote Favorit',
            body: 'Meja kerja yang rapi bikin fokus lebih terjaga: laptop stand, keyboard mekanikal switch senyap, headset untuk rapat daring, dan tentu saja satu cangkir kopi hitam hangat.',
            privacy: 'FRIENDS',
            createdAt: daysAgo(12),
          },
        ],
      })

      // 13. Life Events
      await tx.lifeEvent.createMany({
        data: [
          {
            userId: rizky.id,
            kind: 'STARTED_JOB',
            title: 'Mulai bekerja sebagai Senior Engineer di PT Nusantara Digital Kreatif',
            happenedOn: daysAgo(365),
            privacy: 'PUBLIC',
          },
          {
            userId: nadia.id,
            kind: 'MOVED',
            title: 'Pindah ke Bandung',
            happenedOn: daysAgo(240),
            privacy: 'PUBLIC',
          },
          {
            userId: fajar.id,
            kind: 'GRADUATED',
            title: 'Lulus dari Universitas Indonesia',
            happenedOn: daysAgo(60),
            privacy: 'PUBLIC',
          },
        ],
      })

      // 14. Admin & Moderation tables (Announcement, BlockedWord, Sponsored, Report, Setting, AuditLog)
      const announcement = await tx.announcement.create({
        data: {
          title: 'Selamat Datang di fesbuk!',
          body: 'Terima kasih sudah bergabung di fesbuk. Jaga kenyamanan komunitas dengan saling menghormati di setiap postingan dan komentar.',
          createdBy: actorForAdminTables,
          active: true,
          createdAt: daysAgo(10),
        },
      })

      const blockedWords = ['judol', 'slotgacor', 'pinjolilegal', 'penipuan']
      for (const word of blockedWords) {
        await tx.blockedWord.upsert({
          where: { word },
          update: {},
          create: { word, createdBy: actorForAdminTables, createdAt: daysAgo(10) },
        })
      }

      await tx.sponsored.create({
        data: {
          title: 'Kopi Nusantara — Diskon Beans Lokal 20%',
          body: 'Nikmati biji kopi pilihan dari Aceh Gayo, Toraja, dan Flores langsung ke rumahmu.',
          imageUrl: 'https://picsum.photos/seed/fesbuk-ads-kopi/600/320',
          linkUrl: 'https://example.com/kopi-nusantara',
          active: true,
          startsAt: daysAgo(5),
          endsAt: daysAhead(30),
          createdBy: actorForAdminTables,
          createdAt: daysAgo(5),
        },
      })

      await tx.report.create({
        data: {
          reporterId: sari.id,
          targetType: 'POST',
          targetId: p5.id,
          reason: 'OTHER',
          note: 'Contoh laporan uji coba di antrean moderasi.',
          status: 'PENDING',
          createdAt: hoursAgo(12),
        },
      })

      await tx.setting.upsert({
        where: { key: 'maintenance_mode' },
        update: {},
        create: { key: 'maintenance_mode', value: false },
      })
      await tx.setting.upsert({
        where: { key: 'registration_open' },
        update: {},
        create: { key: 'registration_open', value: true },
      })

      await tx.auditLog.create({
        data: {
          adminId: actorForAdminTables,
          action: 'SEED_PROD_INIT',
          targetType: 'SYSTEM',
          detail: { accounts: ACCOUNTS.length, language: 'id' },
          ip: '127.0.0.1',
          createdAt: now ? new Date(now) : new Date(),
        },
      })

      // 15. Notifications
      await tx.notification.createMany({
        data: [
          {
            userId: rizky.id,
            actorId: nadia.id,
            type: 'LIKE',
            postId: p1.id,
            readAt: null,
            createdAt: minsAgo(100),
          },
          {
            userId: rizky.id,
            actorId: dimas.id,
            type: 'COMMENT',
            postId: p1.id,
            commentId: c1.id,
            readAt: null,
            createdAt: minsAgo(90),
          },
          {
            userId: rizky.id,
            actorId: fajar.id,
            type: 'FRIEND_REQUEST',
            readAt: null,
            createdAt: daysAgo(2),
          },
          {
            userId: rizky.id,
            actorId: nadia.id,
            type: 'WALL_POST',
            postId: p6.id,
            readAt: daysAgo(1),
            createdAt: daysAgo(2),
          },
          {
            userId: rizky.id,
            actorId: nadia.id,
            type: 'POKE',
            readAt: null,
            createdAt: hoursAgo(3),
          },
          {
            userId: nadia.id,
            actorId: sari.id,
            type: 'COMMENT',
            postId: p2.id,
            commentId: c3.id,
            readAt: null,
            createdAt: hoursAgo(4),
          },
          {
            userId: sari.id,
            actorId: nadia.id,
            type: 'TAG',
            postId: p2.id,
            readAt: hoursAgo(3),
            createdAt: hoursAgo(5),
          },
          {
            userId: sari.id,
            actorId: actorForAdminTables,
            type: 'ANNOUNCEMENT',
            announcementId: announcement.id,
            readAt: null,
            createdAt: daysAgo(9),
          },
        ],
      })
    },
    { timeout: 30_000 },
  )

  console.log(
    '[seed:prod] Berhasil mengisi 5 akun dummy berbahasa Indonesia beserta seluruh data relasi:',
  )
  for (const a of ACCOUNTS) {
    console.log(`  - ${a.displayName} (@${a.username} / ${a.email}) | password: fesbuk-demo`)
  }
}

seedProd()
  .catch((e) => {
    console.error('[seed:prod] Gagal:', e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
