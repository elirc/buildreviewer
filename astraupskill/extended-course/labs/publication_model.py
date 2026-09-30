"""Pure teaching model: no network, application imports, or durable storage."""
from dataclasses import dataclass, field

class Rejected(Exception): pass
class Ambiguous(Exception): pass

@dataclass
class World:
    state: str = 'DRAFT'
    remote: list = field(default_factory=list)
    review_id: str | None = None

    def claim(self):
        if self.state != 'DRAFT': return False
        self.state = 'PUBLISHING'
        return True

    def finish(self, outcome):
        if self.state != 'PUBLISHING': raise ValueError('claim required')
        if outcome == 'rejected':
            self.state = 'DRAFT'
            raise Rejected('modeled definite rejection')
        if outcome == 'unknown':
            raise Ambiguous('modeled transport uncertainty')
        remote_id = f'review-{len(self.remote)+1}'
        self.remote.append(remote_id)
        if outcome == 'local-failure':
            raise Ambiguous('remote accepted; local commit failed')
        self.review_id = remote_id
        self.state = 'PUBLISHED'

def checks():
    w=World(); assert w.claim() and not w.claim(), 'one claimant'
    w=World(); w.claim()
    try: w.finish('rejected')
    except Rejected: pass
    assert w.state=='DRAFT' and not w.remote, 'definite rejection releases'
    w=World(); w.claim()
    try: w.finish('unknown')
    except Ambiguous: pass
    assert w.state=='PUBLISHING' and not w.claim(), 'unknown stays gated'
    w=World(); w.claim()
    try: w.finish('local-failure')
    except Ambiguous: pass
    assert len(w.remote)==1 and w.review_id is None, 'remote and local differ'
    assert not w.claim(), 'local failure cannot authorize duplicate'
    w=World(); w.claim(); w.finish('success')
    assert w.state=='PUBLISHED' and w.review_id==w.remote[0], 'success records identity'
    print('6 publication-model properties passed; no application or provider execution')

if __name__=='__main__': checks()
