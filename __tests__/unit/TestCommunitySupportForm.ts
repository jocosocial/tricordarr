import {CommunitySupportReportIntent, CommunitySupportReportStatus} from '#src/Enums/CommunitySupport';
import {
  getEmptyCommunitySupportReportFormValues,
  getEmptyCommunitySupportStatusFormValues,
  toCommunitySupportReportCreateData,
  toCommunitySupportStatusChangeData,
} from '#src/Libraries/CommunitySupport/CommunitySupportForm';

const filled = () => ({
  ...getEmptyCommunitySupportReportFormValues('  Pat  '),
  experienceTime: ' Tuesday night ',
  experienceLocation: ' Pool deck ',
  experienceDescription: ' Something happened ',
});

describe('toCommunitySupportReportCreateData', () => {
  it('trims required text and drops blank optional fields', () => {
    const data = toCommunitySupportReportCreateData(filled());
    expect(data.memberName).toBe('Pat');
    expect(data.experienceTime).toBe('Tuesday night');
    expect(data.experienceLocation).toBe('Pool deck');
    expect(data.experienceDescription).toBe('Something happened');
    expect(data.reporterName).toBeUndefined();
    expect(data.reporterCabin).toBeUndefined();
    expect(data.preferredOutcome).toBeUndefined();
    expect(data.livedExperiences).toBeUndefined();
    expect(data.intent).toBe(CommunitySupportReportIntent.followUp);
  });

  it('sends a picked account as an ID and drops its free-text counterpart', () => {
    const data = toCommunitySupportReportCreateData({
      ...filled(),
      reporterUser: {userID: 'r1', username: 'reporter'},
      reporterHandleText: 'typed handle',
      subjectUser: {userID: 's1', username: 'subject'},
      subjectName: 'Typed Name',
    });
    expect(data.reporterUserID).toBe('r1');
    expect(data.reporterHandleText).toBeUndefined();
    expect(data.subjectUserID).toBe('s1');
    expect(data.subjectName).toBeUndefined();
  });

  it('keeps free text when no account is picked', () => {
    const data = toCommunitySupportReportCreateData({
      ...filled(),
      reporterHandleText: ' @someone ',
      subjectName: ' Typed Name ',
    });
    expect(data.reporterUserID).toBeUndefined();
    expect(data.reporterHandleText).toBe('@someone');
    expect(data.subjectUserID).toBeUndefined();
    expect(data.subjectName).toBe('Typed Name');
  });
});

describe('status change form', () => {
  it('starts on a status other than the current one', () => {
    expect(getEmptyCommunitySupportStatusFormValues(CommunitySupportReportStatus.new).status).toBe(
      CommunitySupportReportStatus.inProgress,
    );
    expect(getEmptyCommunitySupportStatusFormValues(CommunitySupportReportStatus.resolved).status).toBe(
      CommunitySupportReportStatus.new,
    );
  });

  it('drops a blank note', () => {
    expect(
      toCommunitySupportStatusChangeData({status: CommunitySupportReportStatus.resolved, note: '   '}).note,
    ).toBeUndefined();
    expect(
      toCommunitySupportStatusChangeData({status: CommunitySupportReportStatus.resolved, note: ' done '}).note,
    ).toBe('done');
  });
});
