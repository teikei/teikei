import axios from 'axios'
import {
  getTestDbConnectionString,
  setupIntegrationTestDb,
  truncateTestDb
} from '../../../db/integrationTestSetup.js'
import appLauncher from '../../app.ts'

describe('geocoder service', () => {
  let app: ReturnType<typeof appLauncher.startApp>
  const kassel = {
    id: 'here:cm:namedplace:20236524',
    title: 'Kassel, Hessen, Deutschland',
    address: {
      label: 'Kassel, Hessen, Deutschland',
      postalCode: '34117',
      city: 'Kassel',
      state: 'Hessen',
      countryCode: 'DEU'
    },
    position: { lat: 51.31667, lng: 9.5 }
  }
  const lookup = (data: object) =>
    vi.spyOn(axios, 'get').mockResolvedValue({ data })
  const lookedUpId = (spy: ReturnType<typeof lookup>) =>
    (spy.mock.calls[0][1] as { params: { id: string } }).params.id

  beforeAll(async () => {
    await setupIntegrationTestDb()
    app = appLauncher.startApp({
      postgres: {
        client: 'pg',
        connection: getTestDbConnectionString
      }
    })
  })
  afterAll(async () => {
    await truncateTestDb()
  })

  it('looks up a bare number as a named place', async () => {
    const spy = lookup(kassel)

    await app.service('geocoder').create({ locationid: '20236524' })

    expect(lookedUpId(spy)).toBe('here:cm:namedplace:20236524')
  })

  it('looks up other ids unchanged', async () => {
    const spy = lookup(kassel)

    await app
      .service('geocoder')
      .create({ locationid: 'here:af:streetsection:abc' })

    expect(lookedUpId(spy)).toBe('here:af:streetsection:abc')
  })

  it('returns the display area of the place', async () => {
    lookup({
      ...kassel,
      mapView: { west: 9.35, south: 51.26, east: 9.57, north: 51.37 }
    })

    expect(
      await app.service('geocoder').create({ locationid: '20236524' })
    ).toEqual({
      id: 'here:cm:namedplace:20236524',
      street: undefined,
      houseNumber: null,
      postalCode: '34117',
      city: 'Kassel',
      state: 'Hessen',
      country: 'DEU',
      longitude: 9.5,
      latitude: 51.31667,
      bbox: [9.35, 51.26, 9.57, 51.37]
    })
  })

  it('omits the display area when there is none', async () => {
    lookup(kassel)

    const result = await app
      .service('geocoder')
      .create({ locationid: '20236524' })

    expect(result).not.toHaveProperty('bbox')
  })

  it('requires a location id', async () => {
    await expect(app.service('geocoder').create({})).rejects.toMatchObject({
      name: 'BadRequest'
    })
  })
})
