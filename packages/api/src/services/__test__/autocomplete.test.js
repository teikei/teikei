import axios from 'axios'
import {
  getTestDbConnectionString,
  setupIntegrationTestDb,
  truncateTestDb
} from '../../../db/integrationTestSetup.js'
import appLauncher from '../../app.ts'

describe('autocomplete service', () => {
  let app
  beforeAll(async () => {
    await setupIntegrationTestDb()
    app = appLauncher.startApp({
      postgres: {
        client: 'pg',
        connection: getTestDbConnectionString
      }
    })
  })
  afterEach(async () => {
    await truncateTestDb()
  })

  it('gets registered', () => {
    expect(app.service('autocomplete')).toBeTruthy()
  })

  it('has no find method', () => {
    expect(app.service('autocomplete').find).toEqual(undefined)
  })

  it('has no get method', () => {
    expect(app.service('autocomplete').get).toEqual(undefined)
  })

  it('has no update method', () => {
    expect(app.service('autocomplete').update).toEqual(undefined)
  })

  it('has no patch method', () => {
    expect(app.service('autocomplete').patch).toEqual(undefined)
  })

  it('has no remove method', () => {
    expect(app.service('autocomplete').remove).toEqual(undefined)
  })

  describe('suggestions', () => {
    const hereItem = (id, label, administrativeAreaType) => ({
      id,
      title: label,
      administrativeAreaType,
      position: { lat: 51.3, lng: 9.5 },
      address: { label, countryCode: 'DEU' }
    })
    const suggestion = (id, title, administrativeAreaType) => ({
      id,
      title,
      position: { lat: 51.3, lng: 9.5 },
      type: 'location',
      administrativeAreaType,
      countryCode: 'DEU'
    })

    beforeEach(() => {
      vi.spyOn(axios, 'get').mockResolvedValue({
        data: {
          items: [
            hereItem('here:cm:namedplace:1', 'Kassel, Hessen', 'city'),
            hereItem('here:cm:namedplace:2', 'Landkreis Kassel', 'county'),
            hereItem('here:cm:namedplace:3', 'Hessen, Deutschland', 'state')
          ]
        }
      })
    })

    it('leaves out districts but keeps cities and states', async () => {
      expect(
        await app
          .service('autocomplete')
          .create({ text: 'Kassel' }, { query: {} })
      ).toEqual([
        suggestion('here:cm:namedplace:1', 'Kassel, Hessen', 'city'),
        suggestion('here:cm:namedplace:3', 'Hessen, Deutschland', 'state')
      ])
    })

    it('lists matching entries before places', async () => {
      await app
        .get('kysely')
        .insertInto('farms')
        .values({ name: 'Kasseler Hof', city: 'Kassel' })
        .execute()
      await app.service('searchindex').create({})

      const result = await app
        .service('autocomplete')
        .create({ text: 'Kassel' }, { query: { entries: 'true' } })

      expect(result.map(({ title }) => title)).toEqual([
        'Kasseler Hof',
        'Kassel, Hessen',
        'Hessen, Deutschland'
      ])
    })
  })
})
