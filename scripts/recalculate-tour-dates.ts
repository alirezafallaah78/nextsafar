import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🔍 شروع recalculated کردن TourDate ها...')

  // 1. تمام تورها را بگیر
  const tours = await prisma.tour.findMany({
    include: {
      hotelRelations: { include: { prices: true } },
      cabinCategories: { include: { prices: true } },
      hotelPackages: { include: { prices: true } },
      cruiseSegments: { include: { prices: true } },
      dates: true,
    },
  })

  console.log(`✓ ${tours.length} تور پیدا شد`)

  for (const tour of tours) {
    console.log(`\n📦 پردازش تور: ${tour.title}`)

    // 2. محاسبه قیمت پایه از fixedPrimaryRates یا اولین هتل
    const fixedPrimary = tour.fixedPrimaryRates as any
    let basePrice = 0

    if (fixedPrimary?.doublePrice) {
      basePrice = fixedPrimary.doublePrice
      console.log(`  💰 قیمت از fixedPrimaryRates: ${basePrice}`)
    } else if (tour.hotelRelations.length > 0) {
      const firstHotel = tour.hotelRelations[0]
      const irrPrice = firstHotel.prices.find(p => p.currency === 'IRR')
      if (irrPrice) {
        basePrice = irrPrice.doublePrice
        console.log(`  💰 قیمت از اولین هتل: ${basePrice}`)
      }
    }

    if (basePrice === 0) {
      console.log('  ⚠️ قیمت پایه پیدا نشد، رد شد')
      continue
    }

    // 3. آپدیت تمام TourDate ها
    for (const date of tour.dates) {
      const computedPrices = {
        IRR: {
          double: basePrice,
          single: basePrice,
          extraBed: basePrice,
          childNoBed: Math.round(basePrice * 0.5),
          infant: 0,
        },
      }

      // اگر ارز دوم داریم
      if (tour.secondaryCurrency) {
        const secondaryFixed = fixedPrimary?.[tour.secondaryCurrency]
        if (secondaryFixed) {
          computedPrices[tour.secondaryCurrency] = {
            double: secondaryFixed.doublePrice || 0,
            single: secondaryFixed.singlePrice || 0,
            extraBed: secondaryFixed.extraBedPrice || 0,
            childNoBed: secondaryFixed.childNoBedPrice || 0,
            infant: secondaryFixed.infantPrice || 0,
          }
        }
      }

      await prisma.tourDate.update({
        where: { id: date.id },
        data: {
          adultPrice: basePrice,
          singlePrice: basePrice,
          childPrice: Math.round(basePrice * 0.5),
          infantPrice: 0,
          computedPrices,
        },
      })

      console.log(`  ✓ تاریخ ${date.startDate} آپدیت شد: ${basePrice}`)
    }

    // 4. آپدیت اولین TourHotelPrice
    if (tour.hotelRelations.length > 0) {
      const firstHotel = tour.hotelRelations[0]
      await prisma.tourHotelPrice.updateMany({
        where: {
          relationId: firstHotel.id,
          currency: 'IRR',
        },
        data: {
          doublePrice: basePrice,
          singlePrice: basePrice,
          extraBedPrice: basePrice,
          childNoBedPrice: Math.round(basePrice * 0.5),
          infantPrice: 0,
        },
      })
      console.log(`  ✓ TourHotelPrice آپدیت شد`)
    }
  }

  console.log('\n✅ تمام شد!')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
